#!/bin/bash

echo "🔥 Firebase Web App Setup Script"
echo "================================"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

echo "✅ Node.js version: $(node -v)"
echo ""

# Check if Firebase CLI is installed
if ! command -v firebase &> /dev/null; then
    echo "📦 Installing Firebase CLI globally..."
    npm install -g firebase-tools
else
    echo "✅ Firebase CLI is already installed"
fi

echo ""
echo "📦 Installing project dependencies..."
npm install

echo ""
echo "📦 Installing Cloud Functions dependencies..."
cd functions
npm install
cd ..

echo ""
echo "🎨 Project structure created successfully!"
echo ""
echo "📋 Next steps:"
echo "1. Create a Firebase project at https://console.firebase.google.com"
echo "2. Update src/config/firebase.js with your Firebase configuration"
echo "3. Run 'firebase login' to authenticate"
echo "4. Run 'firebase init' to connect this project to your Firebase project"
echo "5. Enable Authentication methods in Firebase Console"
echo "6. Run 'npm run dev' to start the development server"
echo ""
echo "📖 See README.md for detailed instructions"
echo ""
echo "✨ Setup complete! Happy coding!"