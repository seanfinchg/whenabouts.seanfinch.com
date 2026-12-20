import React from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useTheme } from "../contexts/theme";

type LayoutProps = {
  children: React.ReactNode;
};

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { theme } = useTheme();
  const themeClass =
    theme === "light" ? "bg-light-mode text-dark-mode" : "bg-dark-mode text-light-mode";

  return (
    <div className={`flex flex-col min-h-screen justify-between ${themeClass}`}>
      <Navbar />
      <main>{children}</main>
      <Footer />
    </div>
  );
};

export default Layout;
