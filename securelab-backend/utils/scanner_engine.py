"""
SecureLab Backend - Scanner Engine v3
Enhanced vulnerability scanner: SQLi, XSS, Headers, SSL, CORS, Open Redirect, DNS
"""

import requests, ssl, socket, hashlib, re, time
from bs4 import BeautifulSoup
from urllib.parse import urljoin, urlparse, urlencode, parse_qs, urlunparse
from typing import List, Dict, Tuple
from datetime import datetime

HAS_VALIDATORS = False
try:
    import validators
    HAS_VALIDATORS = True
except ImportError:
    pass

HAS_CACHE = False
_scan_cache: dict = {}
try:
    from cachetools import TTLCache
    _scan_cache = TTLCache(maxsize=200, ttl=600)
    HAS_CACHE = True
except ImportError:
    pass

HAS_DNS = False
try:
    import dns.resolver, dns.zone, dns.query
    HAS_DNS = True
except ImportError:
    pass

HAS_OPENSSL = False
try:
    from OpenSSL import SSL as OpenSSL_SSL
    HAS_OPENSSL = True
except ImportError:
    pass


class ScannerEngine:
    def __init__(self, url: str, scan_type: str = "full", timeout: int = 12):
        self.base_url = url.rstrip("/")
        self.scan_type = scan_type
        self.timeout = timeout
        self.results: List[Dict] = []
        self.base_response_text = ""
        self.headers = {
            "User-Agent": "SecureLab-Scanner/3.0 (Educational Security Tool)",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        }
        self.session = requests.Session()
        self.session.headers.update(self.headers)

    async def check_sqli(self) -> List[Dict]:
        return await self._check_sqli()

    async def check_xss(self) -> List[Dict]:
        return await self._check_xss()

    @staticmethod
    def validate_url(url: str) -> Tuple[bool, str]:
        if HAS_VALIDATORS:
            return (bool(validators.url(url)), "ok" if validators.url(url) else "Invalid URL")
        parsed = urlparse(url)
        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            return False, "URL must start with http:// or https://"
        return True, "ok"

    async def run_scan(self) -> List[Dict]:
        print(f"Starting {self.scan_type} scan for: {self.base_url}")
        cache_key = hashlib.md5(f"{self.base_url}:{self.scan_type}".encode()).hexdigest()
        if HAS_CACHE and cache_key in _scan_cache:
            self.results = _scan_cache[cache_key]
            return self.results

        valid, msg = self.validate_url(self.base_url)
        if not valid:
            return [{"type": "Invalid URL", "severity": "high", "description": msg,
                     "fix": "Use a valid URL starting with http:// or https://",
                     "location": self.base_url, "evidence": "URL validation failed"}]

        if not await self._check_site_reachable():
            return [{"type": "Connection Error", "severity": "high",
                     "description": "Could not connect to the target URL.",
                     "fix": "Verify the URL is correct and the server is online.",
                     "location": self.base_url, "evidence": "Connection refused or timeout"}]

        self.results.extend(await self._check_sqli())
        self.results.extend(await self._check_xss())

        if self.scan_type in ["full", "deep"]:
            self.results.extend(await self._check_security_headers())
            self.results.extend(await self._check_ssl())
            self.results.extend(await self._check_cors())
            self.results.extend(await self._check_open_redirect())

        if self.scan_type == "deep":
            self.results.extend(await self._check_sensitive_files())
            self.results.extend(await self._check_info_disclosure())
            self.results.extend(await self._check_dns_info())

        self.results = self._deduplicate(self.results)
        if HAS_CACHE:
            _scan_cache[cache_key] = self.results
        print(f"Scan done. Found {len(self.results)} issues")
        return self.results

    def _deduplicate(self, findings):
        seen, unique = set(), []
        for f in findings:
            key = (f.get("type",""), f.get("location",""))
            if key not in seen:
                seen.add(key)
                unique.append(f)
        return unique

    async def _check_site_reachable(self) -> bool:
        try:
            r = self.session.get(self.base_url, timeout=10, allow_redirects=True)
            self.base_response_text = r.text
            return r.status_code < 500
        except Exception:
            return False

    def _get_baseline(self) -> str:
        if self.base_response_text:
            return self.base_response_text
        try:
            r = self.session.get(self.base_url, timeout=self.timeout)
            self.base_response_text = r.text
            return r.text
        except Exception:
            return ""

    async def _check_ssl(self) -> List[Dict]:
        findings = []
        hostname = urlparse(self.base_url).hostname
        if not hostname:
            return findings
        if self.base_url.startswith("http://"):
            findings.append({"type": "No HTTPS", "severity": "high",
                "description": "Site uses unencrypted HTTP - data can be intercepted.",
                "fix": "Get an SSL cert (Let Encrypt is free) and redirect HTTP to HTTPS.",
                "location": self.base_url, "evidence": "URL uses http:// scheme"})
            return findings
        try:
            ctx = ssl.create_default_context()
            with ctx.wrap_socket(socket.socket(), server_hostname=hostname) as s:
                s.settimeout(8)
                s.connect((hostname, 443))
                cert = s.getpeercert()
                expire_str = cert.get("notAfter", "")
                if expire_str:
                    try:
                        expire_date = datetime.strptime(expire_str, "%b %d %H:%M:%S %Y %Z")
                        days_left = (expire_date - datetime.utcnow()).days
                        if days_left < 0:
                            findings.append({"type": "SSL Certificate Expired", "severity": "high",
                                "description": f"SSL cert expired {abs(days_left)} days ago.",
                                "fix": "Renew your SSL certificate immediately.",
                                "location": self.base_url, "evidence": f"Expired: {expire_str}"})
                        elif days_left < 30:
                            findings.append({"type": "SSL Certificate Expiring Soon",
                                "severity": "high" if days_left < 7 else "medium",
                                "description": f"SSL cert expires in {days_left} days.",
                                "fix": "Renew the certificate and enable auto-renewal.",
                                "location": self.base_url, "evidence": f"Expires: {expire_str}"})
                    except ValueError:
                        pass
        except ssl.SSLCertVerificationError as e:
            findings.append({"type": "SSL Certificate Verification Failed", "severity": "high",
                "description": "SSL cert could not be verified (self-signed or untrusted CA).",
                "fix": "Use a cert from a trusted CA (Let Encrypt, DigiCert, etc.).",
                "location": self.base_url, "evidence": str(e)[:120]})
        except ssl.SSLError as e:
            findings.append({"type": "SSL Configuration Error", "severity": "high",
                "description": "SSL config error. Server may use an outdated protocol.",
                "fix": "Use TLS 1.2+ and disable SSLv2/v3/TLS 1.0/1.1.",
                "location": self.base_url, "evidence": str(e)[:120]})
        except Exception:
            pass
        return findings

    async def _check_cors(self) -> List[Dict]:
        findings = []
        evil = "https://evil-attacker.com"
        try:
            r = self.session.get(self.base_url, headers={**self.headers, "Origin": evil}, timeout=8)
            acao = r.headers.get("Access-Control-Allow-Origin", "")
            acac = r.headers.get("Access-Control-Allow-Credentials", "").lower()
            if acao == "*" and acac == "true":
                findings.append({"type": "Critical CORS Misconfiguration", "severity": "high",
                    "description": "Wildcard CORS with credentials - any site can read user data.",
                    "fix": "Never use * with Allow-Credentials. Specify trusted origins.",
                    "location": self.base_url, "evidence": f"ACAO: {acao} | ACAC: {acac}"})
            elif acao == evil:
                findings.append({"type": "CORS - Arbitrary Origin Reflected", "severity": "high" if acac=="true" else "medium",
                    "description": "Server reflects any Origin - allows cross-origin data access.",
                    "fix": "Use a strict whitelist instead of reflecting request origin.",
                    "location": self.base_url, "evidence": f"Reflected: {evil}"})
            r2 = self.session.get(self.base_url, headers={**self.headers, "Origin": "null"}, timeout=8)
            if r2.headers.get("Access-Control-Allow-Origin","") == "null":
                findings.append({"type": "CORS - Null Origin Allowed", "severity": "medium",
                    "description": "Server accepts null Origin - exploitable via sandboxed iframes.",
                    "fix": "Remove null from allowed origins.", "location": self.base_url,
                    "evidence": "ACAO: null accepted"})
        except Exception:
            pass
        return findings

    async def _check_open_redirect(self) -> List[Dict]:
        findings = []
        for param in ["redirect","url","next","return","returnUrl","callback","goto","dest"]:
            for payload in ["//evil.com","https://evil.com"]:
                try:
                    r = self.session.get(self.base_url, params={param: payload}, timeout=6, allow_redirects=False)
                    loc = r.headers.get("Location","")
                    if r.status_code in [301,302,303,307,308] and "evil.com" in loc:
                        findings.append({"type": "Open Redirect Vulnerability", "severity": "medium",
                            "description": f"Param '{param}' allows redirect to external sites - phishing risk.",
                            "fix": "Whitelist redirect URLs or validate they belong to your domain.",
                            "location": f"{self.base_url}?{param}={payload}",
                            "evidence": f"Param: {param} -> Location: {loc[:80]}"})
                        return findings
                except Exception:
                    pass
        return findings

    async def _check_dns_info(self) -> List[Dict]:
        findings = []
        if not HAS_DNS:
            return findings
        hostname = urlparse(self.base_url).hostname or ""
        domain = ".".join(hostname.split(".")[-2:]) if "." in hostname else hostname
        if not domain:
            return findings
        try:
            try:
                answers = dns.resolver.resolve(domain, "TXT", lifetime=5)
                spf = any("v=spf1" in str(r) for r in answers)
                if not spf:
                    findings.append({"type": "Missing SPF Record", "severity": "low",
                        "description": "No SPF record - makes email spoofing easier.",
                        "fix": "Add TXT: v=spf1 include:your-mail-server -all",
                        "location": domain, "evidence": "No SPF found"})
            except Exception:
                pass
            try:
                dmarc = dns.resolver.resolve(f"_dmarc.{domain}", "TXT", lifetime=5)
                if not any("v=DMARC1" in str(r) for r in dmarc):
                    raise Exception("none")
            except Exception:
                findings.append({"type": "Missing DMARC Record", "severity": "low",
                    "description": "No DMARC record - no email spoofing protection.",
                    "fix": "Add TXT at _dmarc.yourdomain.com: v=DMARC1; p=reject; rua=mailto:security@yourdomain.com",
                    "location": domain, "evidence": f"No DMARC at _dmarc.{domain}"})
        except Exception:
            pass
        return findings

    async def _check_sqli(self) -> List[Dict]:
        findings = []
        sql_patterns = [
            r"you have an error in your sql syntax", r"warning.*mysql_",
            r"supplied argument is not a valid mysql",
            r"microsoft ole db provider for sql server",
            r"unclosed quotation mark after the character string",
            r"ora-\d{4,5}", r"sqlite3\.operationalerror",
            r"pg_query\(\).*failed", r"sql syntax.*near",
        ]
        payloads = ["'", '"', "' OR '1'='1", "' OR 1=1--"]

        try:
            baseline = self._get_baseline()
            for p in sql_patterns:
                m = re.search(p, baseline, re.IGNORECASE)
                if m:
                    findings.append({"type": "SQL Error Disclosure (Passive)", "severity": "high",
                        "description": "Page exposes SQL errors revealing DB structure.",
                        "fix": "Disable detailed errors in production. Use prepared statements.",
                        "location": self.base_url, "evidence": f"Pattern: {m.group()[:80]}"})
                    break

            parsed = urlparse(self.base_url)
            params = parse_qs(parsed.query)
            if params:
                for pname in list(params.keys())[:4]:
                    for payload in payloads[:3]:
                        tp = dict(params)
                        tp[pname] = [payload]
                        test_url = urlunparse(parsed._replace(query=urlencode(tp, doseq=True)))
                        try:
                            r = self.session.get(test_url, timeout=self.timeout)
                            for pat in sql_patterns:
                                if re.search(pat, r.text, re.IGNORECASE):
                                    if not any("URL Parameter" in f["type"] for f in findings):
                                        findings.append({"type": "SQL Injection - URL Parameter (Confirmed)", "severity": "high",
                                            "description": f"SQL payload in '{pname}' triggered DB error.",
                                            "fix": "Use parameterized queries.",
                                            "location": test_url[:150], "evidence": f"Param: {pname} | Payload: {payload}"})
                                    break
                        except Exception:
                            pass

                if self.scan_type in ["full","deep"]:
                    for pname in list(params.keys())[:2]:
                        for db_t, payload, delay in [("MySQL","1' AND SLEEP(3)--",3)]:
                            tp = dict(params)
                            tp[pname] = [payload]
                            test_url = urlunparse(parsed._replace(query=urlencode(tp, doseq=True)))
                            try:
                                start = time.time()
                                self.session.get(test_url, timeout=delay+5)
                                if time.time()-start >= delay*0.8:
                                    if not any("Time-Based" in f["type"] for f in findings):
                                        findings.append({"type": f"SQL Injection - Time-Based Blind ({db_t})", "severity": "high",
                                            "description": f"Sleep payload caused {time.time()-start:.1f}s delay.",
                                            "fix": "Use prepared statements.",
                                            "location": test_url[:150], "evidence": f"DB: {db_t}"})
                            except requests.Timeout:
                                if not any("Time-Based" in f["type"] for f in findings):
                                    findings.append({"type": f"SQL Injection - Time-Based Blind ({db_t} Timeout)", "severity": "high",
                                        "description": "Sleep payload caused timeout - blind SQLi likely.",
                                        "fix": "Use prepared statements.",
                                        "location": test_url[:150], "evidence": f"DB: {db_t}"})
                            except Exception:
                                pass

            soup = BeautifulSoup(baseline, "html.parser")
            for form in soup.find_all("form")[:3]:
                action = form.get("action","")
                method = form.get("method","get").lower()
                form_url = urljoin(self.base_url, action) if action else self.base_url
                inputs = form.find_all("input")
                text_ins = [i for i in inputs if i.get("type","text") in ["text","email","search","password",""] and i.get("name")]
                if not text_ins:
                    continue
                for payload in ["'","' OR '1'='1"]:
                    fd = {}
                    for inp in inputs:
                        n = inp.get("name")
                        if not n: continue
                        t = inp.get("type","text").lower()
                        fd[n] = inp.get("value","") if t=="hidden" else payload if t in ["text","email","search","password",""] else "on" if t=="checkbox" else inp.get("value","test")
                    try:
                        r = (self.session.post(form_url, data=fd) if method=="post" else self.session.get(form_url, params=fd))
                        for pat in sql_patterns:
                            m = re.search(pat, r.text, re.IGNORECASE)
                            if m:
                                if not any("Form Input" in f["type"] for f in findings):
                                    findings.append({"type": "SQL Injection - Form Input (Confirmed)", "severity": "high",
                                        "description": "SQL payload in form triggered DB error.",
                                        "fix": "Sanitize all form inputs. Use ORM or prepared statements.",
                                        "location": form_url[:150], "evidence": f"Payload: {payload}"})
                                break
                    except Exception:
                        pass
        except Exception as e:
            print(f"SQLi check error: {e}")
        return findings

    async def _check_xss(self) -> List[Dict]:
        findings = []
        marker = "SLAB_XSS_7391"
        payloads = [f"<{marker}>", f'"><{marker}>', f"'><{marker}>"]

        def is_reflected(text):
            return marker in text and bool(re.search(rf"<\s*{marker}", text, re.IGNORECASE))

        try:
            baseline = self._get_baseline()
            soup = BeautifulSoup(baseline, "html.parser")
            parsed = urlparse(self.base_url)
            params = parse_qs(parsed.query) or {"q":["t"],"search":["t"],"id":["1"]}

            for pname in list(params.keys())[:4]:
                found = False
                for payload in payloads[:2]:
                    if found: break
                    try:
                        r = self.session.get(self.base_url, params={pname: payload}, timeout=self.timeout)
                        if is_reflected(r.text):
                            if not any("Reflected XSS" in f["type"] for f in findings):
                                findings.append({"type": "Reflected XSS - URL Parameter (Confirmed)", "severity": "high",
                                    "description": f"Param '{pname}' reflects input as raw HTML.",
                                    "fix": "Apply HTML encoding to all output. Use Content-Security-Policy.",
                                    "location": f"{self.base_url}?{pname}=[payload]",
                                    "evidence": f"Param: {pname} reflected unencoded"})
                            found = True
                    except Exception:
                        pass

            for form in soup.find_all("form")[:3]:
                action = form.get("action","")
                method = form.get("method","get").lower()
                form_url = urljoin(self.base_url, action) if action else self.base_url
                inputs = form.find_all("input")
                text_ins = [i for i in inputs if i.get("type","text") not in ["submit","hidden","checkbox","radio","file"] and i.get("name")]
                if not text_ins: continue
                payload = f"<{marker}>"
                fd = {}
                for inp in inputs:
                    n = inp.get("name")
                    if not n: continue
                    t = inp.get("type","text").lower()
                    fd[n] = inp.get("value","") if t=="hidden" else "1" if t=="number" else payload if t in ["text","search","email","tel","password",""] else inp.get("value","test")
                try:
                    r = (self.session.post(form_url, data=fd) if method=="post" else self.session.get(form_url, params=fd))
                    if is_reflected(r.text):
                        if not any("Form Input" in f["type"] for f in findings):
                            findings.append({"type": "XSS - Form Input (Confirmed)", "severity": "high",
                                "description": "Form reflects input as raw HTML.",
                                "fix": "Escape all user data before rendering.",
                                "location": form_url[:150], "evidence": "HTML tag reflected via form"})
                except Exception:
                    pass

            try:
                rh = self.session.head(self.base_url, timeout=8)
                h = {k.lower():v for k,v in rh.headers.items()}
                csp = h.get("content-security-policy","")
                if csp:
                    for ind in ["unsafe-inline","unsafe-eval","data:"]:
                        if ind in csp and "script-src" in csp:
                            findings.append({"type": "Weak Content Security Policy", "severity": "medium",
                                "description": f"CSP allows {ind} in script-src.",
                                "fix": f"Remove {ind}. Use nonces or hashes.",
                                "location": self.base_url, "evidence": f"CSP: {csp[:120]}"})
                            break
            except Exception:
                pass

            http_scripts = [s for s in soup.find_all("script", src=True) if s.get("src","").startswith("http://")]
            if http_scripts:
                findings.append({"type": "Insecure Script Source (HTTP)", "severity": "medium",
                    "description": f"{len(http_scripts)} JS file(s) loaded over HTTP.",
                    "fix": "Load all resources via HTTPS. Use Subresource Integrity (SRI).",
                    "location": self.base_url, "evidence": f"{len(http_scripts)} http:// scripts"})

        except Exception as e:
            print(f"XSS check error: {e}")
        return findings

    async def _check_security_headers(self) -> List[Dict]:
        findings = []
        try:
            r = self.session.get(self.base_url, timeout=self.timeout)
            headers = {k.lower():v for k,v in r.headers.items()}
            checks = [
                ("strict-transport-security","Missing HSTS Header","medium",
                 "No HSTS - browser may connect via HTTP.",
                 "Add: Strict-Transport-Security: max-age=31536000; includeSubDomains; preload"),
                ("content-security-policy","Missing Content-Security-Policy","medium",
                 "No CSP increases XSS risk.",
                 "Add: Content-Security-Policy: default-src 'self'"),
                ("x-content-type-options","Missing X-Content-Type-Options","low",
                 "Browser may MIME-sniff responses.",
                 "Add: X-Content-Type-Options: nosniff"),
                ("x-frame-options","Missing X-Frame-Options","low",
                 "Site can be embedded in iframes - clickjacking risk.",
                 "Add: X-Frame-Options: SAMEORIGIN"),
                ("referrer-policy","Missing Referrer-Policy","low",
                 "URL data may leak to external sites.",
                 "Add: Referrer-Policy: strict-origin-when-cross-origin"),
                ("permissions-policy","Missing Permissions-Policy","low",
                 "Browser features not restricted.",
                 "Add: Permissions-Policy: geolocation=(), camera=(), microphone=()"),
            ]
            for hdr, vtype, sev, desc, fix in checks:
                if hdr not in headers:
                    findings.append({"type": vtype, "severity": sev, "description": desc, "fix": fix,
                        "location": self.base_url, "evidence": f"Header {hdr!r} missing"})
            cookie = headers.get("set-cookie","")
            if cookie and "httponly" not in cookie.lower():
                findings.append({"type": "Missing HttpOnly Cookie Flag", "severity": "medium",
                    "description": "Cookies lack HttpOnly - JS can read them (XSS session theft).",
                    "fix": "Add HttpOnly to all sensitive cookies.",
                    "location": self.base_url, "evidence": f"Set-Cookie: {cookie[:80]}"})
        except Exception as e:
            print(f"Headers check error: {e}")
        return findings

    async def _check_sensitive_files(self) -> List[Dict]:
        findings = []
        paths = ["/.env","/.env.local","/.env.production","/.git/config","/.git/HEAD",
                 "/wp-config.php","/backup.zip","/backup.sql","/dump.sql",
                 "/config.php","/config.json","/robots.txt","/phpmyadmin","/admin"]
        kw = ["password","secret","api_key","private_key","<?php","[core]","token="]
        always = ["/.env","/.env.local","/.env.production","/.git/config","/.git/HEAD",
                   "/wp-config.php","/backup.zip","/backup.sql","/dump.sql"]
        for path in paths:
            try:
                test_url = self.base_url.rstrip("/") + path
                r = self.session.get(test_url, timeout=6, allow_redirects=False)
                if r.status_code == 200:
                    c = r.text.lower()[:1000]
                    if any(k in c for k in kw) or path in always:
                        findings.append({"type": f"Sensitive File Exposed: {path}", "severity": "high",
                            "description": f"'{path}' is publicly accessible and may contain credentials.",
                            "fix": f"Block access to '{path}'. Move sensitive files outside web root.",
                            "location": test_url, "evidence": f"HTTP 200 | {len(r.content)} bytes"})
                elif r.status_code == 403 and path in always:
                    findings.append({"type": f"Sensitive Path Exists (Restricted): {path}", "severity": "low",
                        "description": f"'{path}' exists but restricted (403). Ensure permanent protection.",
                        "fix": "Move file outside web root entirely.",
                        "location": test_url, "evidence": "HTTP 403"})
            except Exception:
                pass
        return findings

    async def _check_info_disclosure(self) -> List[Dict]:
        findings = []
        try:
            r = self.session.get(self.base_url, timeout=self.timeout)
            headers, html = r.headers, r.text
            server = headers.get("Server","")
            if server and re.search(r"[\d.]{3,}", server):
                findings.append({"type": "Server Version Disclosure", "severity": "low",
                    "description": f"Server header reveals version: {server!r}.",
                    "fix": "Hide version: Apache: ServerTokens Prod | Nginx: server_tokens off",
                    "location": self.base_url, "evidence": f"Server: {server}"})
            pb = headers.get("X-Powered-By","")
            if pb:
                findings.append({"type": "Technology Disclosure (X-Powered-By)", "severity": "low",
                    "description": f"X-Powered-By reveals technology: {pb!r}.",
                    "fix": "Remove header: PHP: expose_php=Off | Express: app.disable('x-powered-by')",
                    "location": self.base_url, "evidence": f"X-Powered-By: {pb}"})
            skw = ["password","credential","key","secret","debug","api","token","admin"]
            for c in re.findall(r"<!--(.*?)-->", html, re.DOTALL):
                s = c.strip()
                if len(s)>5 and any(k in s.lower() for k in skw):
                    findings.append({"type": "Sensitive Info in HTML Comment", "severity": "medium",
                        "description": "HTML comments contain sensitive keywords.",
                        "fix": "Remove all sensitive comments from HTML in production.",
                        "location": self.base_url, "evidence": f"<!--{s[:100]}-->"})
                    break
        except Exception as e:
            print(f"Info disclosure error: {e}")
        return findings

    def get_summary(self) -> Dict:
        if not self.results:
            return {"total":0,"high":0,"medium":0,"low":0,"types":{}}
        summary = {"total":len(self.results),
                   "high":sum(1 for r in self.results if r.get("severity")=="high"),
                   "medium":sum(1 for r in self.results if r.get("severity")=="medium"),
                   "low":sum(1 for r in self.results if r.get("severity")=="low"),
                   "types":{}}
        for r in self.results:
            t = r.get("type","Unknown")
            summary["types"][t] = summary["types"].get(t,0)+1
        return summary

    def __del__(self):
        try: self.session.close()
        except Exception: pass


async def quick_scan(url): return await ScannerEngine(url, scan_type="quick").run_scan()
async def full_scan(url): return await ScannerEngine(url, scan_type="full").run_scan()
async def deep_scan(url): return await ScannerEngine(url, scan_type="deep").run_scan()

def is_safe_to_scan(url: str) -> bool:
    try:
        hostname = (urlparse(url).hostname or "").lower()
        blocked = ["localhost","127.0.0.1","0.0.0.0","::1"]
        prefixes = ["192.168.","10.","172.16.","172.17.","172.18.","172.19.","172.20.","172.21.","172.22.","172.23.","172.24.","172.25.","172.26.","172.27.","172.28.","172.29.","172.30.","172.31."]
        sensitive = ["google.com","facebook.com","github.com",".gov",".mil","bank","paypal"]
        if any(b in hostname for b in blocked): return False
        if any(hostname.startswith(p) for p in prefixes): return False
        if any(s in hostname for s in sensitive): return False
        return True
    except Exception:
        return False