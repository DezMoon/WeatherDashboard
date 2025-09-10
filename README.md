# 🌍 Vue.js Weather Dashboard

A modern, responsive weather dashboard built with Vue.js 3, featuring multilingual support (English/German) and real-time weather data from OpenWeatherMap API.

## ✨ Features

- **🔍 City Search**: Search weather by city name
- **📍 Current Location**: Get weather for your current location
- **🌤️ Current Weather**: Temperature, humidity, wind speed, pressure, and more
- **📅 3-Day Forecast**: Extended weather forecast
- **🌐 Multilingual**: Switch between English and German
- **📱 Responsive**: Mobile-first design with Tailwind CSS
- **⚡ Fast**: Built with Vite for optimal performance
- **🎨 Modern UI**: Glass morphism design with smooth transitions

## 🚀 Live Demo

Perfect for presenting technical capabilities in interviews or client meetings.

## 🛠️ Tech Stack

- **Vue.js 3** - Progressive JavaScript framework
- **Vue Router** - Official router for Vue.js
- **Vue I18n** - Internationalization plugin
- **Tailwind CSS** - Utility-first CSS framework
- **Axios** - HTTP client for API requests
- **Vite** - Next generation frontend tooling
- **OpenWeatherMap API** - Weather data provider

## 📦 Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd vue-weather-dashboard
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Get OpenWeatherMap API Key**

   - Sign up at [OpenWeatherMap](https://openweathermap.org/api)
   - Get your free API key
   - Replace the API key in `src/services/weatherService.js`

4. **Run the development server**

   ```bash
   npm run dev
   ```

5. **Build for production**
   ```bash
   npm run build
   ```

## 🌟 Usage

1. **Search by City**: Enter a city name and click "Search"
2. **Current Location**: Click the 📍 button to use your current location
3. **Language Toggle**: Switch between EN/DE in the header
4. **View Details**: See current weather and 3-day forecast

## 🏗️ Project Structure

```
src/
├── components/
│   ├── SearchBar.vue      # Search input and location button
│   ├── WeatherCard.vue    # Current weather display
│   └── ForecastCard.vue   # 3-day forecast
├── locales/
│   ├── en.json           # English translations
│   └── de.json           # German translations
├── services/
│   └── weatherService.js  # API integration
├── views/
│   └── Home.vue          # Main view component
├── App.vue               # Root component
├── main.js               # Application entry point
└── router.js             # Vue Router configuration
```

## 🎯 Key Features Demonstration

### Vue.js Competence

- Composition API usage
- Component architecture
- Reactive state management
- Event handling and props

### API Integration

- Async/await patterns
- Error handling
- HTTP requests with Axios
- Data transformation

### Internationalization

- Vue I18n implementation
- Dynamic language switching
- Localized date formatting
- Cultural awareness

### Responsive Design

- Mobile-first approach
- Tailwind CSS utilities
- Glass morphism effects
- Smooth animations

### Error Handling

- Network error management
- User-friendly error messages
- Loading states
- Fallback scenarios

## 🌐 API Configuration

The project uses OpenWeatherMap API. To use your own API key:

1. Open `src/services/weatherService.js`
2. Replace the `API_KEY` constant with your key:
   ```javascript
   const API_KEY = "your-api-key-here";
   ```

## 📱 Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

## 🎉 Interview Presentation

This project demonstrates:

- **Technical Skills**: Vue.js, modern JavaScript, API integration
- **Attention to Detail**: Error handling, loading states, responsive design
- **Cultural Awareness**: Multilingual support for international teams
- **Professional Approach**: Clean code, documentation, best practices

Perfect for showcasing full-stack development capabilities in 2-3 minutes!
