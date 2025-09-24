"use client";

import CreatorsSlider from "./components/CreatorsSlider";
import Feed from "./components/Feed";

export default function App() {
  return (
    <div className="flex flex-col min-h-screen pb-safe-bottom">
      <CreatorsSlider />
      <Feed />
    </div>
  );
}
