import { useEffect, useState } from "react";
import { FaMapMarkerAlt, FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { FaMotorcycle, FaCar, FaBolt } from "react-icons/fa6";

import bg1 from "../assets/bg1.png";
import bg2 from "../assets/bg2.png";
import scooter from "../assets/scooter.svg";
import sports from "../assets/sports.svg";
import cruiser from "../assets/cruiser.svg";
import commuter from "../assets/commuter.svg";

import WhyChooseUs from "./WhyChooseUs";
import HowItWorks from "./HowItWorks";
import ReviewsAndFAQ from "./Review";
import JourneySection from "./Journey";
import Footer from "./Footer";

const Home = () => {
  const images = [bg1, bg2];
  const [currentBg, setCurrentBg] = useState(0);
  const [selectedLocation, setSelectedLocation] = useState("BTM 1ST Stage (Near GR Residency)");
  const [vehicleType, setVehicleType] = useState("Bike");

  
  const generateTimeSlots = () => {
    const times = [];
    for (let hour = 0; hour < 24; hour++) {
      for (let min = 0; min < 60; min += 30) {
        const hour12 = hour % 12 === 0 ? 12 : hour % 12;
        const suffix = hour < 12 ? "AM" : "PM";
        const minuteStr = min === 0 ? "00" : "30";
        times.push(`${hour12.toString().padStart(2, '0')}:${minuteStr} ${suffix}`);
      }
    }
    return times;
  };

  const timeOptions = generateTimeSlots();

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentBg((prev) => (prev + 1) % images.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const goToNext = () => {
    setCurrentBg((prev) => (prev + 1) % images.length);
  };

  const goToPrev = () => {
    setCurrentBg((prev) => (prev - 1 + images.length) % images.length);
  };

  return (
    <div className="w-full h-screen relative mt-20">
      
      <div className="relative h-1/2 w-full overflow-hidden">
        {images.map((img, index) => (
          <img
            key={index}
            src={img}
            alt={`bg-${index}`}
            className={`absolute top-0 left-0 w-full h-full object-cover transition-opacity duration-1000 ${
              index === currentBg ? "opacity-100 z-0" : "opacity-0 z-0"
            }`}
          />
        ))}

        
        <button
          onClick={goToPrev}
          className="absolute left-4 top-1/2 -translate-y-1/2 z-10 bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-80 transition"
        >
          <FaChevronLeft />
        </button>
        <button
          onClick={goToNext}
          className="absolute right-4 top-1/2 -translate-y-1/2 z-10 bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-80 transition"
        >
          <FaChevronRight />
        </button>
      </div>

      
      <div className="w-full flex justify-center z-20 -mt-32 mb-2 relative">
        <div className="flex justify-center gap-4 mb-4 text-base font-semibold bg-white px-4 py-2 rounded-lg shadow-md">
          {["Bike", "Car", "EV"].map((type) => {
            const Icon = type === "Bike" ? FaMotorcycle : type === "Car" ? FaCar : FaBolt;
            return (
              <button
                key={type}
                onClick={() => setVehicleType(type)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                  vehicleType === type ? "bg-red-600 text-white" : "bg-white text-black"
                }`}
              >
                <Icon /> {type}
              </button>
            );
          })}
        </div>
      </div>

      
      <div className="w-full flex justify-center  relative z-20 -mt-4 px-4">
        <div className="bg-white rounded-xl shadow-lg px-6 py-6 flex flex-wrap sm:flex-nowrap items-start sm:items-center gap-4 max-w-6xl w-full">
          
          
          <div className="flex flex-col gap-1 w-full sm:w-[25%]">
            <label className="text-sm font-medium text-gray-500">Pick-up location</label>
            <div className="flex items-center gap-2 border border-red-400 rounded px-4 py-2 bg-white">
              <FaMapMarkerAlt className="text-red-600" />
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="w-full outline-none text-sm bg-transparent appearance-none"
              >
                {["BTM 1ST Stage (Near GR Residency)", "HSR Layout", "Koramangala", "Marathahalli"].map(
                  (loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          
          <div className="flex flex-col gap-1 w-full sm:w-[15%]">
            <label className="text-sm font-medium text-gray-500">Pick-up date</label>
            <div className="flex items-center border border-gray-300 rounded px-3 py-2 bg-white">
              <input
                type="date"
                className="w-full outline-none text-sm bg-transparent"
              />
            </div>
          </div>

          
          <div className="flex flex-col gap-1 w-full sm:w-[12%]">
            <label className="text-sm font-medium text-gray-500">Time</label>
            <div className="flex items-center border border-gray-300 rounded px-3 py-2 bg-white">
              <select className="w-full outline-none text-sm bg-transparent">
                {timeOptions.map((time, idx) => (
                  <option key={idx} value={time}>
                    {time}
                  </option>
                ))}
              </select>
            </div>
          </div>

          
          <div className="flex flex-col gap-1 w-full sm:w-[15%]">
            <label className="text-sm font-medium text-gray-500">Drop-off date</label>
            <div className="flex items-center border border-gray-300 rounded px-3 py-2 bg-white">
              <input
                type="date"
                className="w-full outline-none text-sm bg-transparent"
              />
            </div>
          </div>

          
          <div className="flex flex-col gap-1 w-full sm:w-[12%]">
            <label className="text-sm font-medium text-gray-500">Time</label>
            <div className="flex items-center border border-gray-300 rounded px-3 py-2 bg-white">
              <select className="w-full outline-none text-sm bg-transparent">
                {timeOptions.map((time, idx) => (
                  <option key={idx} value={time}>
                    {time}
                  </option>
                ))}
              </select>
            </div>
          </div>

          
          <div className="flex flex-col gap-1 w-full sm:w-[13%]">
            <label className="invisible select-none">Button</label>
            <button className="bg-black text-white px-6 py-3 rounded text-sm font-semibold flex items-center justify-center gap-2 w-full hover:bg-gray-800 transition">
              Find <span>→</span>
            </button>
          </div>
        </div>
      </div>
<div className="max-w-7xl mx-auto bg-white mt-10 px-4 py-8">
        <h2 className="text-2xl font-bold mb-6">Rent by Category</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-10">
          {[
            { title: "Scooter", icon: scooter },
            { title: "Sports", icon: sports },
            { title: "Cruiser", icon: cruiser },
            { title: "Commuter", icon: commuter },
          ].map((category, index) => (
            <div
              key={index}
              className="border rounded-xl flex flex-col items-center justify-center p-4 shadow-sm hover:shadow-md transition"
            >
              <img src={category.icon} alt={category.title} className="h-16 mb-2" />
              <p className="font-semibold text-gray-700">{category.title}</p>
            </div>
          ))}
        </div>
      </div>
      <WhyChooseUs />
      <HowItWorks />
      <ReviewsAndFAQ />
      <JourneySection />
      <Footer />
    </div>
  );
};

export default Home;
