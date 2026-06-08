# Claude AI Chatbot 🤖

A clean AI chatbot built with the Anthropic Claude API. No frameworks, no build step — just HTML, CSS, and vanilla JS.

## Features
- Multi-turn conversations with memory
- Chat history saved in localStorage
- Typing indicator while Claude responds
- Dark UI with smooth animations
- Code block formatting

## Setup
1. Open `app.js` and replace line 3 with your API key:
   const API_KEY = "sk-ant-your-key-here";

2. Get your key at https://console.anthropic.com

3. Open index.html in your browser — done!

## Security Note
This calls the API from the browser — fine for personal use.
For production, route API calls through a backend server.

## License
MIT