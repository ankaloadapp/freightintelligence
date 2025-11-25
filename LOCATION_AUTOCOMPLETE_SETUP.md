# Location Autocomplete Setup Guide

This guide will help you set up location autocomplete for the freight matching application using Geoapify.

## Why Geoapify?

- **Free Tier**: 3,000 requests/day with no credit card required
- **No Billing**: Unlike Google Places API, no billing setup needed
- **City-Focused**: Perfect for freight applications
- **Simple Integration**: Easy to set up and use

## Setup Steps

### 1. Get Your Free API Key

1. Go to [Geoapify](https://www.geoapify.com/)
2. Click "Get Started for Free" or "Sign Up"
3. Create an account (email + password, or sign in with Google/GitHub)
4. After signing in, go to your [Dashboard](https://myprojects.geoapify.com/)
5. Click on "Your projects" → Default project
6. Copy your API key from the "API Keys" section

### 2. Add API Key to Your Project

1. Create a `.env` file in the root of your project (if it doesn't exist):
   ```bash
   touch .env
   ```

2. Add your Geoapify API key to the `.env` file:
   ```env
   VITE_GEOAPIFY_API_KEY=your_actual_api_key_here
   ```

3. **Important**: Never commit your `.env` file to version control. It's already in `.gitignore`.

### 3. Restart Your Development Server

After adding the API key, restart your development server:

```bash
npm run dev
```

## Features

The location autocomplete provides:

- **Real-time Suggestions**: As users type, they see location suggestions
- **City/Country Format**: Automatically formats addresses in "City, Country" format
- **Keyboard Navigation**: Users can navigate suggestions with arrow keys
- **Click to Select**: Click on any suggestion to auto-fill
- **Port-Friendly**: Optimized for shipping ports and major cities
- **Fallback Mode**: Works even without API key (just no suggestions)

## Usage

The autocomplete is automatically integrated into:
- Origin address field
- Destination address field

Users just need to start typing, and suggestions will appear after 3 characters.

## API Limits

- **Free Tier**: 3,000 requests/day
- **Rate Limit**: Sufficient for development and small-scale production
- **Upgrade**: If you need more, paid plans start at $49/month for 50,000 requests/month

## Troubleshooting

### Autocomplete Not Working?

1. **Check API Key**: Make sure your `.env` file has the correct key
2. **Restart Server**: Always restart dev server after changing `.env`
3. **Check Console**: Open browser console (F12) for error messages
4. **API Key Valid**: Verify key is active in Geoapify dashboard

### Getting "API Key Invalid" Error?

- Make sure you copied the entire API key
- Check for extra spaces before/after the key
- Verify the key in your Geoapify dashboard is active

### No Suggestions Appearing?

- Type at least 3 characters
- Wait 300ms (debounce delay)
- Check your internet connection
- Verify you haven't exceeded daily limit (3000 requests)

## Alternative Options

If you prefer different providers:

### Google Places Autocomplete
- Most accurate
- Requires billing setup
- $2.83-$17.00 per 1,000 requests
- [Setup Guide](https://developers.google.com/maps/documentation/places/web-service/autocomplete)

### Mapbox
- Good quality
- 100,000 requests/month free
- [Sign up](https://www.mapbox.com/)

### LocationIQ
- OpenStreetMap-based
- 5,000 requests/day free
- [Sign up](https://locationiq.com/)

## Support

For issues with:
- **Geoapify API**: Check their [documentation](https://apidocs.geoapify.com/)
- **Integration**: Create an issue in this repository
