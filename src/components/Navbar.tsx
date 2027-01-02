import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { useMediaQuery } from "react-responsive";
import { useTheme } from "../contexts/theme";
import { FaMoon, FaSun } from "react-icons/fa";

const links = [
  { href: "/", text: "Whenabouts" },
  { href: "https://seanfinch.com/", text: "Portfolio Website" },
  { href: "https://seanfinch.com/projects", text: "Projects" },
];

const Links: React.FC<{ onClick?: () => void }> = ({ onClick }) => {
  const location = useLocation();
  return (
    <>
      {links.map((link) => (
        <a
          key={link.href}
          href={link.href}
          className={`font-jost py-4 px-4 hover:font-extrabold text-4xl md:text-lg ${location.pathname === link.href ? "font-extrabold" : ""} text-center`}
          onClick={onClick}
        >
          {link.text}
        </a>
      ))}
    </>
  );
};

// Icon-only button: the label names the action, and the icon is hidden from screen readers.
const ThemeToggle: React.FC<{ theme: string; onClick: () => void }> = ({ theme, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="text-5xl md:text-xl"
    aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
  >
    {theme === "light" ? <FaMoon aria-hidden="true" /> : <FaSun aria-hidden="true" />}
  </button>
);

const Navbar: React.FC = () => {
  // One px below Tailwind's md (48rem = 768px): at exactly 768px the old max-width: 768px query
  // chose the mobile layout while md: hid the menu button, leaving no way to reach the links.
  const isMobile = useMediaQuery({ query: "(max-width: 767.98px)" });
  const [isOpen, setIsOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  // Escape closes the open phone menu and puts focus back on the button that opened it.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setIsOpen(false);
      menuButtonRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen]);

  const toggleTheme = () => {
    setTheme((prevTheme) => (prevTheme === "light" ? "dark" : "light"));
  };

  const getThemeCSS = () => {
    return theme === "light"
      ? "bg-ultra-light-mode text-ultra-dark-mode"
      : "bg-ultra-dark-mode text-light-mode";
  };

  const getStyleForMobileNavbar = (): string => {
    return isMobile
      ? `fixed top-24 left-0 w-screen rounded-br-lg rounded-bl-lg ${getThemeCSS()} flex flex-col 
        transition-opacity transition-height ${isOpen ? "opacity-100 h-auto" : "opacity-0 h-0"}`
      : "w-full flex justify-around items-center";
  };

  return (
    <nav
      aria-label="Main"
      className={`w-full text-center flex justify-between px-4 h-24 md:h-16 items-center ${getThemeCSS()}`}
    >
      <div className="flex items-center w-full">
        {isMobile && (
          <button
            ref={menuButtonRef}
            type="button"
            className="text-6xl"
            aria-label={isOpen ? "Close menu" : "Open menu"}
            aria-expanded={isOpen}
            onClick={() => {
              setIsOpen(!isOpen);
            }}
          >
            <span aria-hidden="true">☰</span>
          </button>
        )}
        <div className={getStyleForMobileNavbar()}>
          {(isOpen || !isMobile) && (
            <Links
              onClick={() => {
                setIsOpen(false);
              }}
            />
          )}
          {!isMobile && <ThemeToggle theme={theme} onClick={toggleTheme} />}
        </div>
      </div>
      {isMobile && <ThemeToggle theme={theme} onClick={toggleTheme} />}
    </nav>
  );
};

export default Navbar;
