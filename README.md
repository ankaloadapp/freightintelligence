# Firebase Web App with React

A modern web application built with React, Firebase Authentication, Firestore, and Cloud Functions.

## Features

- 🔐 **Authentication**: Email/password and Google Sign-In
- 💾 **Cloud Firestore**: Real-time NoSQL database
- ⚡ **Cloud Functions**: Serverless backend logic
- 🎨 **Tailwind CSS**: Modern, responsive UI
- 🔥 **Vite**: Fast development and build tool
- 🚀 **Firebase Hosting**: Global CDN deployment

## Prerequisites

- Node.js 16+ and npm
- Firebase CLI (`npm install -g firebase-tools`)
- A Firebase project

## Setup Instructions

### 1. Install Dependencies

```bash
# Install main app dependencies
npm install

# Install functions dependencies
cd functions
npm install
cd ..
```

### 2. Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click "Create Project" and follow the setup wizard
3. Enable Authentication, Firestore, and Functions

### 3. Configure Firebase

1. In Firebase Console, go to Project Settings > General
2. Scroll down to "Your apps" and click "Web" icon (</>)
3. Register your app with a nickname
4. Copy the Firebase configuration

### 4. Update Firebase Configuration

Edit `src/config/firebase.js` and replace the placeholder values with your Firebase config:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_ACTUAL_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID",
  measurementId: "YOUR_MEASUREMENT_ID"
};
```

### 5. Enable Authentication Methods

In Firebase Console:
1. Go to Authentication > Sign-in method
2. Enable "Email/Password"
3. Enable "Google" (configure with your OAuth consent screen)

### 6. Initialize Firebase in Your Project

```bash
# Login to Firebase
firebase login

# Initialize Firebase in your project
firebase init

# Select:
# - Firestore
# - Functions
# - Hosting
# - Use existing project (select your project)
# - Use default files locations
# - Configure as single-page app: Yes
# - Set up automatic builds: No (optional)
```

### 7. Update .firebaserc

Create or update `.firebaserc` with your project ID:

```json
{
  "projects": {
    "default": "YOUR_PROJECT_ID"
  }
}
```

## Development

### Run the Development Server

```bash
npm run dev
```

The app will open at [http://localhost:3000](http://localhost:3000)

### Test Firebase Functions Locally

```bash
# Start Firebase emulators
firebase emulators:start

# Or just functions emulator
cd functions
npm run serve
```

## Project Structure

```
firebase-web-app/
├── src/
│   ├── components/        # Reusable components
│   │   ├── ProtectedRoute.jsx
│   │   └── FunctionsCaller.jsx
│   ├── config/           # Firebase configuration
│   │   └── firebase.js
│   ├── contexts/         # React contexts
│   │   └── AuthContext.jsx
│   ├── pages/            # Page components
│   │   ├── Home.jsx
│   │   ├── Login.jsx
│   │   ├── Signup.jsx
│   │   ├── Dashboard.jsx
│   │   └── ResetPassword.jsx
│   ├── App.jsx           # Main app component
│   ├── main.jsx          # Entry point
│   └── index.css         # Global styles
├── functions/            # Cloud Functions
│   ├── index.js         # Function definitions
│   └── package.json
├── firebase.json        # Firebase configuration
├── firestore.rules      # Security rules
└── package.json
```

## Adding Your Content

### 1. Modify the Dashboard

Edit `src/pages/Dashboard.jsx` to add your specific content and features.

### 2. Create New Pages

Create new components in `src/pages/` and add routes in `src/App.jsx`:

```jsx
<Route 
  path="/your-page" 
  element={
    <ProtectedRoute>
      <YourPage />
    </ProtectedRoute>
  } 
/>
```

### 3. Add Firebase Functions

Edit `functions/index.js` to add your custom cloud functions:

```javascript
exports.yourFunction = functions.https.onCall(async (data, context) => {
  // Your function logic
  return { result: "success" };
});
```

### 4. Call Functions from React

Use the `FunctionsCaller` component as a template:

```javascript
import { httpsCallable } from 'firebase/functions';
import { functions } from '../config/firebase';

const yourFunction = httpsCallable(functions, 'yourFunction');
const result = await yourFunction({ yourData: 'value' });
```

## Firestore Usage

### Add Data

```javascript
import { db } from '../config/firebase';
import { collection, addDoc } from 'firebase/firestore';

const docRef = await addDoc(collection(db, "your-collection"), {
  field: "value",
  timestamp: new Date()
});
```

### Read Data

```javascript
import { collection, getDocs } from 'firebase/firestore';

const querySnapshot = await getDocs(collection(db, "your-collection"));
querySnapshot.forEach((doc) => {
  console.log(doc.id, " => ", doc.data());
});
```

## Deployment

### Build the App

```bash
npm run build
```

### Deploy to Firebase

```bash
# Deploy everything
firebase deploy

# Deploy only hosting
firebase deploy --only hosting

# Deploy only functions
firebase deploy --only functions
```

Your app will be available at:
- `https://YOUR_PROJECT_ID.web.app`
- `https://YOUR_PROJECT_ID.firebaseapp.com`

## Environment Variables

For sensitive data, create a `.env` file:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

Then update `src/config/firebase.js`:

```javascript
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  // ... etc
};
```

## Security Rules

Update `firestore.rules` based on your requirements:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Your security rules
  }
}
```

## Troubleshooting

### Functions not deploying
- Ensure Node.js version matches Functions requirements
- Check `functions/package.json` for correct Node version

### Authentication not working
- Verify Firebase config is correct
- Check that authentication methods are enabled in Firebase Console

### Firestore permission denied
- Review and update your security rules
- Check if user is properly authenticated

## Additional Resources

- [Firebase Documentation](https://firebase.google.com/docs)
- [React Documentation](https://react.dev)
- [Tailwind CSS](https://tailwindcss.com)
- [Vite Documentation](https://vitejs.dev)

## License

MIT