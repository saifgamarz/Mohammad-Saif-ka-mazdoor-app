import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { Welcome } from './pages/Welcome';
import { WorkerHome } from './pages/worker/WorkerHome';
import { EmployerHome } from './pages/employer/EmployerHome';
import { PostJob } from './pages/employer/PostJob';
import { Profile } from './pages/Profile';
import { MyJobs } from './pages/worker/MyJobs';
import { Messages } from './pages/Messages';
import { Auth } from './pages/Auth';

const PrivateRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { user } = useApp();
  return user ? children : <Navigate to="/" />;
};

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<Welcome />} />
      <Route path="/auth" element={<Auth />} />
      
      <Route path="/worker-home" element={
        <PrivateRoute>
            <WorkerHome />
        </PrivateRoute>
      } />
      
      <Route path="/employer-home" element={
        <PrivateRoute>
            <EmployerHome />
        </PrivateRoute>
      } />

      <Route path="/post-job" element={
        <PrivateRoute>
            <PostJob />
        </PrivateRoute>
      } />

      <Route path="/profile" element={
        <PrivateRoute>
            <Profile />
        </PrivateRoute>
      } />

      <Route path="/my-jobs" element={
         <PrivateRoute>
             <MyJobs />
         </PrivateRoute>
      } />

      <Route path="/messages" element={
         <PrivateRoute>
             <Messages />
         </PrivateRoute>
      } />

      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AppProvider>
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </AppProvider>
  );
}