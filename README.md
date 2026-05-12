# SecureLab — Web Vulnerability Scanner Platform

> A full-stack web vulnerability scanner with an integrated cybersecurity education center, built with React + FastAPI.

## Features

- **Multi-Mode Scanner**: Quick, Full, and Deep scanning for SQL Injection, XSS, Security Headers, and more
- **Professional PDF Reports**: Auto-generated security assessment reports
- **Security Education Center**: 5-tab learning platform covering cybersecurity fundamentals, vulnerabilities, OWASP Top 10, and career paths
- **Full Arabic Support**: Complete bilingual (Arabic/English) interface with RTL layout
- **Firebase Authentication**: Secure user management with role-based access control
- **Admin Panel**: User and scan management for administrators

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Frontend | React 18 + Vite |
| Backend | FastAPI (Python) |
| Database | Firebase Firestore |
| Auth | Firebase Authentication |
| Styling | Tailwind CSS + Custom Dark Theme |
| PDF | jsPDF + jsPDF-AutoTable |
| i18n | react-i18next |

## Getting Started

### Prerequisites
- Node.js 18+
- Python 3.10+
- Firebase project with Firestore and Authentication enabled

### Backend Setup
```bash
cd securelab-backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt

# Add your Firebase service account key
# Download from Firebase Console > Project Settings > Service Accounts
# Save as: serviceAccountKey.json

# Create .env file (see .env.example)
uvicorn app.main:app --reload --port 8000
```

### Frontend Setup
```bash
cd securelab-frontend
npm install

# Create .env file (see .env.example)
npm run dev
```

### Access
- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

## Project Structure

```
securelab/
├── securelab-backend/
│   ├── app/            # FastAPI app config & main entry
│   ├── routes/         # API endpoints (auth, scan)
│   ├── utils/          # Scanner engine, Firebase service, report generator
│   ├── tests/          # Unit tests
│   └── requirements.txt
├── securelab-frontend/
│   ├── src/
│   │   ├── components/ # Reusable UI components (Navbar, ResultCard, etc.)
│   │   ├── pages/      # Page components (Home, Scanner, Education, etc.)
│   │   └── utils/      # API client, Firebase config, i18n translations
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## Author

**Adel Elsayed Mostafa** — Student ID: 21510739

## License

This project is developed for educational purposes as part of a graduation project.
