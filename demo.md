# OpenHub Demo Guide

## 🎉 Welcome to OpenHub!

Your university student social platform is now running! Here's how to explore all the features:

## 🌐 Access the Application

- **Frontend**: https://work-1-qciemekqwvhqbswi.prod-runtime.all-hands.dev (port 12000)
- **Backend API**: http://localhost:3001/api/health

## 🚀 Getting Started

### 1. Create Your Account
1. Visit the application URL above
2. Click "Get Started" or "Sign Up"
3. Fill in your details:
   - Use a university email (e.g., john.doe@harvard.edu)
   - Select your university from the dropdown
   - Add your year of study and major

### 2. Explore the Platform

#### 🏠 Dashboard
- View posts from students at your university and beyond
- Create your own posts with different types (General, Academic, Event, Job, Housing)
- Like and comment on posts
- Set post visibility (Public, University Only, Connections Only)

#### 👤 Profile Management
- View and edit your profile
- See your posts and connections
- Add a bio and academic information

#### 🔍 Search & Discovery
- Search for students by name or username
- Filter by university
- Send connection requests
- Discover students from around the world

#### 💬 Real-time Messaging
- Chat with your connections
- Real-time message delivery
- See online status and typing indicators

#### 🏛️ University Pages
- Explore your university's community
- See fellow students, groups, and events
- Join university-specific groups

## 🎯 Key Features

### ✅ University-based Authentication
- Email domain verification
- Student status confirmation
- University-specific communities

### ✅ Dual Networking
- Connect with students from your university
- Network with international students
- Cross-university collaboration

### ✅ Real-time Communication
- Instant messaging with Socket.io
- Online presence indicators
- Typing notifications

### ✅ Content Sharing
- Multiple post types for different purposes
- Flexible privacy settings
- Like and comment system

### ✅ Discovery Tools
- Advanced search functionality
- University-based filtering
- Connection suggestions

## 🛠️ Technical Stack

- **Frontend**: React 18 + Vite + Tailwind CSS
- **Backend**: Node.js + Express + Socket.io
- **Database**: SQLite (with sample universities pre-loaded)
- **Authentication**: JWT tokens
- **Real-time**: WebSocket connections

## 📊 Sample Data

The platform comes pre-loaded with 10 major universities:
- Harvard University (harvard.edu)
- Stanford University (stanford.edu)
- MIT (mit.edu)
- University of Oxford (ox.ac.uk)
- University of Cambridge (cam.ac.uk)
- University of Toronto (utoronto.ca)
- ETH Zurich (ethz.ch)
- National University of Singapore (nus.edu.sg)
- University of Melbourne (unimelb.edu.au)
- Technical University of Munich (tum.de)

## 🎮 Try These Demo Scenarios

### Scenario 1: New Student Registration
1. Register with a Harvard email (e.g., alice@harvard.edu)
2. Select Harvard University
3. Add your major and year
4. Explore the Harvard community

### Scenario 2: Cross-University Networking
1. Search for students from different universities
2. Send connection requests
3. Start conversations with international students

### Scenario 3: Academic Collaboration
1. Create an "Academic" type post about a project
2. Set visibility to "University Only"
3. Wait for responses from classmates

### Scenario 4: Real-time Messaging
1. Connect with another user
2. Start a conversation
3. Experience real-time message delivery

## 🔧 Development

To modify or extend the platform:

```bash
# Install dependencies
npm run install-all

# Start development servers
npm run dev

# Backend only
cd server && npm run dev

# Frontend only
cd client && npm run dev
```

## 🌟 What Makes OpenHub Special

1. **University-Centric**: Built specifically for the academic environment
2. **Global Reach**: Connect locally and internationally
3. **Real-time**: Instant communication and updates
4. **Privacy-Aware**: Flexible visibility controls
5. **Academic Focus**: Features tailored for student needs

## 🚀 Future Enhancements

- Group chat functionality
- Event management system
- Study group matching
- Academic calendar integration
- File sharing capabilities
- Mobile app development

---

**Enjoy exploring OpenHub - Where University Students Connect! 🎓**