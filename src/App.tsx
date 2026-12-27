import { lazy, Suspense } from 'react';
import { Route, Routes, useParams } from 'react-router-dom';
import { DEMO_STORE_ID } from '@shared/types';

const KioskApp = lazy(() => import('./kiosk/KioskApp'));
const AdminApp = lazy(() => import('./admin/AdminApp'));
const HomePage = lazy(() => import('./site/HomePage'));
const PricingPage = lazy(() => import('./site/PricingPage'));
const LoginPage = lazy(() => import('./site/LoginPage'));
const SignupPage = lazy(() => import('./site/SignupPage'));
const PlatformPage = lazy(() => import('./site/PlatformPage'));

function StoreKiosk() {
  const { storeId } = useParams();
  return <KioskApp storeId={storeId!} />;
}

export default function App() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-gray-500">불러오는 중입니다...</div>}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/demo" element={<KioskApp storeId={DEMO_STORE_ID} demo />} />
        <Route path="/kiosk/:storeId" element={<StoreKiosk />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/admin/*" element={<AdminApp />} />
        <Route path="/platform" element={<PlatformPage />} />
      </Routes>
    </Suspense>
  );
}
