# Keepsake - Travel Journal App ✈️

A simple web app to document your travels. Click on calendar dates to add notes and photos from your trips.

## Table of Contents
1. [Features](#1-features)
2. [Tech Stack](#2-tech-stack)
3. [Project Structure](#3-project-structure)
4. [Installation & Usage](#4-installation--usage)
5. [API Documentation](#5-api-documentation)
6. [Database Structure](#6-database-structure)
7. [Screenshots](#7-screenshots)
8. [AI Usage](#8-ai-usage)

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
│  ├─ uploads/                 # where photos are stored
│  ├─ .env                     # environment variables
│  └─ server.js
│
├─ package.json                # root workspace config
└─ README.md
```

## 4. Installation & Usage

### Prerequisites
Node.js & MongoDB  

### Quick Start
```bash
1. git clone https://github.com/YadiSphere/keepsake.git
2. cd keepsake
3. npm install
4. npm run dev
```

**That's it!** The `npm run dev` command automatically:
- Uses the included .env configuration (ready to use)
- Sets up the database with test data
- Starts the backend server (port 3000)  
- Starts the frontend development server (port 4200)
- Opens your browser automatically

App runs at: http://localhost:4200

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
```
 ![Diagram MongoDB](https://github.com/user-attachments/assets/91e38814-a396-493b-b84f-9f47f744f06c)
```

## 7. Screenshots

### Registration Page
*New users can sign up here*
![image](https://github.com/user-attachments/assets/c57e0fd4-9f87-403f-90ad-506bac12e58d)



### Login Page  
*User authentication*
![image](https://github.com/user-attachments/assets/938f2424-a49f-4f5d-9f93-c75e7953e98f)


### Calendar View
*Main view showing travel dates*
![image](https://github.com/user-attachments/assets/99964945-4f99-476a-9d5a-22c065b1c738)



### Gallery Modal
*Add entries and photos for selected date*
![image](https://github.com/user-attachments/assets/d3364614-d936-43f8-bda6-6f88dd0e5570)


### Photo Upload
*Interface for multiple photo uploads*
![image](https://github.com/user-attachments/assets/40c5773e-4bd5-4472-85b4-9ec135beb9b4)


## 8. AI Usage

| Tool | Purpose |
|------|---------|
| ChatGPT | Planning, code optimization, README creation |
| Claude | Code optimization, understanding complex concepts, assistance with challenging problems |

---

Project uses npm workspaces for frontend/backend management. Angular frontend talks to Express backend via REST API, user data gets stored in MongoDB. 
