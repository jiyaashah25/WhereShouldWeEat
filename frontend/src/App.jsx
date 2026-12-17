import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar'
import HomePage from './pages/HomePage'
import DiscoverPage from './pages/DiscoverPage'
import RestaurantDetailPage from './pages/RestaurantDetailPage'
import AddRestaurantPage from './pages/AddRestaurantPage'

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/discover" element={<DiscoverPage />} />
          <Route path="/restaurants/:id" element={<RestaurantDetailPage source="mongodb" />} />
          <Route path="/places/:placeId" element={<RestaurantDetailPage source="google" />} />
          <Route path="/add" element={<AddRestaurantPage />} />
        </Routes>
      </main>
      <footer className="footer">
        <div className="container">
          Where Should We Eat? — Discover, filter, and decide your next meal.
        </div>
      </footer>
    </BrowserRouter>
  )
}
