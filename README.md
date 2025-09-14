# API Frontend Application

A modern React frontend application that allows you to interact with APIs using environment variables for secure API key management.

## Features

- 🔐 **Secure API Key Management** - Uses environment variables to store API keys
- 🌐 **Multiple HTTP Methods** - Support for GET, POST, PUT, DELETE requests
- 🎨 **Modern UI** - Beautiful, responsive interface with gradient design
- ⚡ **Real-time Testing** - Test API connections and make requests instantly
- 🔧 **Configurable** - Easy to customize API endpoints and base URLs
- 📱 **Responsive** - Works on desktop and mobile devices

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Edit the `.env` file in the root directory:

```env
# API Configuration
REACT_APP_API_KEY=your_actual_api_key_here
REACT_APP_API_BASE_URL=https://your-api-domain.com
```

**Important:** Replace `your_actual_api_key_here` with your real API key and update the base URL to match your API.

### 3. Start the Development Server

```bash
npm start
```

The application will open in your browser at `http://localhost:3000`.

## Usage

### Testing API Connection

1. Make sure your API key and base URL are configured in the `.env` file
2. Click the "Test Connection" button to verify your API is accessible
3. The app will attempt to connect to `/health` endpoint or the root endpoint

### Making API Requests

1. Select the HTTP method (GET, POST, PUT, DELETE)
2. Enter the endpoint path (e.g., `/api/users`, `/data/items`)
3. For POST/PUT requests, add JSON data in the request body field
4. Click "Send Request" to execute the API call
5. View the response in the response area

### Override Environment Variables

You can also override the environment variables directly in the UI:
- Enter a different API key in the "API Key (Override)" field
- Change the base URL in the "Base URL (Override)" field

## API Service Configuration

The application uses Axios for HTTP requests with the following configuration:

- **API Key Header**: `X-API-Key` (configurable)
- **Content Type**: `application/json`
- **Timeout**: 10 seconds
- **Error Handling**: Automatic error parsing and display

### Customizing API Key Header

To change how the API key is sent, edit `src/services/api.js`:

```javascript
// Current: API key as header
config.headers['X-API-Key'] = API_KEY;

// Alternative: API key as query parameter
config.params = { ...config.params, api_key: API_KEY };

// Alternative: API key in Authorization header
config.headers['Authorization'] = `Bearer ${API_KEY}`;
```

## Project Structure

```
├── public/
│   └── index.html          # HTML template
├── src/
│   ├── services/
│   │   └── api.js          # API service configuration
│   ├── App.js              # Main application component
│   ├── index.js            # React entry point
│   └── index.css           # Global styles
├── .env                    # Environment variables
├── package.json            # Dependencies and scripts
└── README.md              # This file
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `REACT_APP_API_KEY` | Your API key | `your_api_key_here` |
| `REACT_APP_API_BASE_URL` | Base URL for API requests | `https://api.example.com` |

## Security Notes

- Never commit your `.env` file to version control
- The `.env` file is already included in `.gitignore`
- API keys are only sent to the configured base URL
- All requests are logged in the browser console for debugging

## Troubleshooting

### Common Issues

1. **API Key Not Working**
   - Verify the API key is correct in the `.env` file
   - Check if your API expects the key in a different header format
   - Ensure the API key has the necessary permissions

2. **CORS Errors**
   - Your API server needs to allow requests from `http://localhost:3000`
   - Add CORS headers to your API server

3. **Connection Timeout**
   - Check if the base URL is correct
   - Verify your API server is running
   - Check network connectivity

4. **Invalid JSON in Request Body**
   - Ensure JSON is properly formatted
   - Use double quotes for strings
   - Escape special characters

## Building for Production

```bash
npm run build
```

This creates an optimized production build in the `build` folder.

## License

MIT License - feel free to use this project for your own API testing needs!
