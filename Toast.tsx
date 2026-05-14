/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Deploy from './pages/Deploy';
import Login from './pages/Login';
import Console from './pages/Console';
import Docs from './pages/Docs';
import ProjectDashboard from './pages/ProjectDashboard';

import Pricing from './pages/Pricing';
import Checkout from './pages/Checkout';
import AdminDashboard from './pages/Admin';
import TeamManagement from './pages/admin/TeamManagement';
import JoinTeam from './pages/JoinTeam';
import Billing from './pages/Billing';
import Security from './pages/Security';

import ProfileSettings from './pages/profile/Settings';
import UserProfile from './pages/profile/User';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="deploy" element={<Deploy />} />
          <Route path="login" element={<Login />} />
          <Route path="join" element={<JoinTeam />} />
          <Route path="console" element={<Console />} />
          <Route path="docs" element={<Docs />} />
          <Route path="pricing" element={<Pricing />} />
          <Route path="checkout/:planId" element={<Checkout />} />
          <Route path="project/:id" element={<ProjectDashboard />} />
          <Route path="admin" element={<AdminDashboard />} />
          <Route path="admin/team" element={<TeamManagement />} />
          <Route path="billing" element={<Billing />} />
          <Route path="security" element={<Security />} />
          <Route path="profile/settings" element={<ProfileSettings />} />
          <Route path="u/:username" element={<UserProfile />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
