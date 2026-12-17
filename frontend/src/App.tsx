import { Route, Routes } from 'react-router'
import { BookingPage } from './pages/BookingPage.tsx'
import { EventTypeBookingPage } from './pages/EventTypeBookingPage.tsx'
import { HomePage } from './pages/HomePage.tsx'
import { OwnerPage } from './pages/OwnerPage.tsx'

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/book" element={<BookingPage />} />
      <Route path="/book/:eventTypeId" element={<EventTypeBookingPage />} />
      <Route path="/owner" element={<OwnerPage />} />
    </Routes>
  )
}

export default App
