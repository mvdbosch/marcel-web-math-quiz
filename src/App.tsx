import { Routes, Route, Navigate } from 'react-router-dom'
import HomePage from './pages/HomePage'
import MathQuizConfig from './pages/MathQuizConfig'
import SequenceQuizConfig from './pages/SequenceQuizConfig'
import MentalQuizConfig from './pages/MentalQuizConfig'
import SquaresQuizConfig from './pages/SquaresQuizConfig'
import MixedQuizConfig from './pages/MixedQuizConfig'
import QuizRunner from './pages/QuizRunner'
import SummaryPage from './pages/SummaryPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/basis" element={<MentalQuizConfig />} />
      <Route path="/gevorderd" element={<SquaresQuizConfig />} />
      <Route path="/breuken" element={<MathQuizConfig />} />
      <Route path="/reeksen" element={<SequenceQuizConfig />} />
      <Route path="/uitdaging" element={<MixedQuizConfig />} />
      <Route path="/quiz" element={<QuizRunner />} />
      <Route path="/samenvatting" element={<SummaryPage />} />
      <Route path="/rekensommen" element={<Navigate to="/breuken" replace />} />
      <Route path="/hoofdrekenen" element={<Navigate to="/basis" replace />} />
      <Route path="/kwadraten" element={<Navigate to="/gevorderd" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
