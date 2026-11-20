import { Route, Routes } from "react-router-dom";
import AuthProvider from "./auth";
import { Protected } from "./components";
import Workspace from "./Workspace";
import AuthPage from "./pages/AuthPage";

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<AuthPage />} />
        <Route path="/register" element={<AuthPage register />} />
        <Route
          path="/*"
          element={
            <Protected>
              <Workspace />
            </Protected>
          }
        />
      </Routes>
    </AuthProvider>
  );
}

export default App;
