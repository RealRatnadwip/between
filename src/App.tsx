import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { LandingPage } from '@/pages/LandingPage';
import { AuthPage } from '@/pages/AuthPages';
import { JoinSpacePage } from '@/pages/JoinSpacePage';
import { DemoAppPage } from '@/pages/DemoAppPage';
import { LiveAppPage } from '@/pages/LiveAppPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/landing" element={<LandingPage />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/signup" element={<AuthPage mode="signup" />} />
        <Route path="/join/:code" element={<JoinSpacePage />} />
        <Route path="/app/demo/*" element={<DemoAppPage />} />
        <Route path="/app/*" element={<LiveAppPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
