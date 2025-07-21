# Keepsake - Travel Journal App ✈️

A web app to document your travels. Click on calendar dates to add notes and photos from your trips.

## Table of Contents
1. [Features](#1-features)
2. [Tech Stack](#2-tech-stack)
3. [Project Structure](#3-project-structure)
4. [Installation & Usage](#4-installation--usage)
5. [API Documentation](#5-api-documentation)
6. [Database Structure](#6-database-structure)
7. [Screenshots](#7-screenshots)
8. [Development Tools](#8-development-tools)

## 1. Features

📅 Interactive Calendar - Click any date to add travel entries  
📝 Journal Entries - Write about your travel experiences  
📸 Photo Upload - Upload multiple photos per day  
🔐 User Authentication - Register & login with JWT  
📱 Responsive Design - Works on desktop and mobile  
🔄 Live Updates - Calendar updates automatically  

## 2. Tech Stack

Frontend: Angular 18, TypeScript, Bootstrap, FullCalendar  
Backend: Node.js, Express, Mongoose  
Database: MongoDB  
Auth: JWT with bcrypt  
File Upload: Multer  
Styling: SCSS + Bootstrap  

## 3. Project Structure

```
keepsake/
├─ client/                     # Angular frontend
│  ├─ src/app/
│  │  ├─ auth/login/           # login page
│  │  ├─ auth/register/        # signup page  
│  │  ├─ calendar/             # main calendar view
│  │  ├─ gallery/              # photo gallery
│  │  ├─ navbar/               # top navigation
│  │  ├─ footer/               # bottom footer
│  │  ├─ services/             # API calls & data handling
│  │  │  ├─ api.service.ts
│  │  │  ├─ auth.service.ts
│  │  │  └─ calendar-data.service.ts
│  │  └─ models/               # TypeScript interfaces
│  └─ package.json
│
├─ server/                     # Node.js backend
│  ├─ controllers/             # business logic
│  ├─ middleware/              # upload handling etc
│  ├─ models/                  # database schemas
│  │  ├─ user.models.js
│  │  ├─ entry.models.js
│  │  └─ photo.models.js
│  ├─ routes/                  # API endpoints
│  │  ├─ auth.routes.js        # login/register
│  │  ├─ gallery.routes.js     # CRUD for entries
│  │  └─ user.routes.js
│  ├─ services/
│  ├─ .env                     # environment variables
│  └─ server.js
│
├─ package.json                # root workspace config
└─ README.md
```

## Installation & Usage

### Prerequisites
- Node.js 18+
- MongoDB (local or remote)
- Git

### Quick Setup

1. **Clone & Navigate**
   ```bash
   git clone https://github.com/YadiSphere/keepsake.git
   cd keepsake
   ```

2. **Environment Setup**
   ```bash
   cp server/.env.example server/.env
   ```
   
   Edit `server/.env`:
   ```env
   DB_CONNECTION_STRING=mongodb://localhost:27017/keepsake
   JWT_SECRET=your-secret-key-here
   PORT=3000
   ```

3. **Install & Start**
   ```bash
   npm install
   npm run dev (start from root folder)
   ```

### Access
- **App:** http://localhost:4200
- **API:** http://localhost:3000
- **Docs:** [Swagger UI](https://app.swaggerhub.com/apis/YADIGARCC/Keepsake/1.0.0)

### Troubleshooting
- **MongoDB not running:** Start with `mongod`
- **Port conflict:** Change `PORT` in `.env`
- **Dependencies issues:** `rm -rf node_modules package-lock.json && npm install`

### Development Commands
```bash
npm run dev      # Full stack
cd server && npm start    # Backend only
cd client && ng serve     # Frontend only
```

## 5. API Documentation

Full API documentation available at: **[Swagger UI](https://app.swaggerhub.com/apis/YADIGARCC/Keepsake/1.0.0)**

## 6. Database Structure

### Collection: users
```javascript
{
  "_id": "ObjectId",
  "username": "string",
  "email": "string",
  "password": "string (bcrypt hashed)",
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

### Collection: entries
```javascript
{
  "_id": "ObjectId", 
  "user": "ObjectId (ref to User)",
  "travelDate": "Date",
  "textContent": "string",
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

### Collection: photos
```javascript
{
  "_id": "ObjectId",
  "entry": "ObjectId (ref to Entry)", 
  "ImageUrl": "string",
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

### ER Diagram
![Diagram MongoDB](https://github.com/user-attachments/assets/e4e7a16a-e0ce-4f3e-9a2e-f3845cffa4db)


## 7. Screenshots

### Registration Page
*New users can sign up here*
![image](https://github.com/user-attachments/assets/c57e0fd4-9f87-403f-90ad-506bac12e58d)



### Login Page  
*User authentication*
![image](https://github.com/user-attachments/assets/938f2424-a49f-4f5d-9f93-c75e7953e98f)


### Calendar View
*Main view showing travel dates*
![image](https://github.com/user-attachments/assets/71a14604-c8f1-4a07-8e02-7925d6859341)




### Gallery Modal
*Add entries and photos for selected date*
![image](https://github.com/user-attachments/assets/5b030b7c-78a4-4d03-a6d9-435605cf92cc)



### Photo Upload
*Interface for multiple photo uploads*
![image](https://github.com/user-attachments/assets/40c5773e-4bd5-4472-85b4-9ec135beb9b4)


### About Section
*App information and features*
![image]()
![Screenshot 2025-07-21 181755](https://github.com/user-attachments/assets/ca69c90a-7da1-40b3-b496-f328ce93cc6d)


### Delete Account Modal
*Double confirmation for account deletion*
*1.*
![image](<img width="2734" height="1472" alt="2" src="https://github.com/user-attachments/assets/4527980b-e8ab-470e-b2e2-d40468aebc00" />)

*2.*
![immage](<img width="2716" height="1454" alt="4" src="https://github.com/user-attachments/assets/f2dca471-d616-4bc2-a591-69d5ae38767c" />)



## 8. Development Tools

| Tool | Purpose |
|------|---------|
| ChatGPT | Project planning, README Layout |
| Claude | Learning Angular concepts, code guidance, troubleshooting |

### Technical Implementation

Advanced patterns in the code result from:
- Following modern Angular best practices
- Implementing complex features (file upload, data management)
- Learning professional development standards while building
- Using comprehensive error handling and debugging

---

Project uses npm workspaces for frontend/backend management. Angular frontend talks to Express backend via REST API, user data gets stored in MongoDB. 
