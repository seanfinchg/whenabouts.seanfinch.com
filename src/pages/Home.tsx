import { useEffect } from "react";
import { useTheme } from "../contexts/theme";

function Home() {
  const { theme } = useTheme();
  useEffect(() => {
    document.title = "Whenabouts • seanfinch.com";
  }, []);

  return (
    <div
      className={`flex justify-center ${theme === "light" ? "bg-light-mode text-ultra-dark-mode" : "bg-dark-mode text-light-mode"}`}
    >
      <div className="w-full">
        <div className="flex flex-col items-center text-center">
          <h1 className="mt-20 mb-4 text-7xl font-jost font-extrabold">Whenabouts</h1>
          <p className="mb-12 text-4xl font-jost font-bold">Work in Progress. Check back soon!</p>
        </div>
      </div>
    </div>
  );
}

export default Home;
