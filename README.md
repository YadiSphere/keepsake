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
- **Node.js** (version 18 or higher)
- **MongoDB** (running locally or connection string to remote database)
- **Git** for cloning the repository

### Step-by-Step Setup

#### 1. Get the Project
```bash
# Option 1: Download and extract the project files
# OR
# Option 2: Fork this repository and clone your fork
git clone https://github.com/YOUR-USERNAME/keepsake.git
cd keepsake
```

#### 2. Environment Configuration

**Option 1: Copy and modify the template (recommended)**
```bash
# Copy the environment template
cp server/.env.example server/.env

# Open and customize with your values
nano server/.env
```

**Option 2: Create a new .env file from scratch**
```bash
# Create a new .env file
touch server/.env

# Add your configuration
cat > server/.env << 'EOF'
# Database Configuration
DB_CONNECTION_STRING=mongodb://localhost:27017/your-database-name

# Authentication - Generate your own secret!
JWT_SECRET=your-super-secret-key-change-this

# Server Port
PORT=3000
EOF
```

**Configure these variables with YOUR settings:**

```env
# Use your own MongoDB database
DB_CONNECTION_STRING=mongodb://localhost:27017/your-database-name

# Generate your own JWT secret (use a random string)
JWT_SECRET=your-own-super-secret-key-here

# Choose your preferred port
PORT=3000
```

**How to generate a secure JWT secret:**
```bash
# Option 1: Generate random string
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Option 2: Use any random password generator
# Example: mySecretKey123!@#
```

**MongoDB Setup Options:**
- **Local MongoDB:** Use `mongodb://localhost:27017/your-app-name`
- **MongoDB Atlas:** Get connection string from your Atlas dashboard
- **Docker:** Use `mongodb://localhost:27017/keepsake` (if running MongoDB in Docker)

#### 3. Install Dependencies
```bash
# Install all dependencies for both frontend and backend
npm install
```

#### 4. Start the Application
```bash
# Start both backend and frontend servers
npm run dev
```

This command will:
- Start the MongoDB connection
- Launch the backend server on `http://localhost:3000`
- Launch the Angular frontend on `http://localhost:4200`
- Automatically open your browser to the application

#### 5. Access the Application
- **Frontend:** http://localhost:4200
- **Backend API:** http://localhost:3000
- **API Documentation:** [Swagger UI](https://app.swaggerhub.com/apis/YADIGARCC/Keepsake/1.0.0)

### Troubleshooting

**MongoDB Connection Issues:**
- Make sure MongoDB is running locally: `mongod`
- Or update `DB_CONNECTION_STRING` in `.env` with your MongoDB connection string

**Port Already in Use:**
- Change `PORT=3000` in `.env` to a different port
- Angular port can be changed in `angular.json`

**Dependencies Issues:**
```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Development Workflow

**Start Development:**
```bash
npm run dev
```

**Backend Only:**
```bash
cd server
npm start
```

**Frontend Only:**
```bash
cd client  
ng serve
```

**Build for Production:**
```bash
npm run build
```


#### 5. Access the Application
- **Frontend:** http://localhost:4200
- **Backend API:** http://localhost:3000
- **API Documentation:** [Swagger UI](https://app.swaggerhub.com/apis/YADIGARCC/Keepsake/1.0.0)

### Troubleshooting

**MongoDB Connection Issues:**
- Make sure MongoDB is running locally: `mongod`
- Or update `DB_CONNECTION_STRING` in `.env` with your MongoDB connection string

**Port Already in Use:**
- Change `PORT=3000` in `.env` to a different port
- Angular port can be changed in `angular.json`

**Dependencies Issues:**
```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Development Workflow

**Start Development:**
```bash
npm run dev
```

**Backend Only:**
```bash
cd server
npm start
```

**Frontend Only:**
```bash
cd client  
ng serve
```

**Build for Production:**
```bash
npm run build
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


## 8. AI Usage

| Tool | Purpose |
|------|---------|
| ChatGPT | Planning, README creation |
| Claude | Code optimization, understanding complex concepts, assistance with challenging problems |

---

Project uses npm workspaces for frontend/backend management. Angular frontend talks to Express backend via REST API, user data gets stored in MongoDB. 
