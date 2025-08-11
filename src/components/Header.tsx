import { useState,  useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { FaPhoneAlt, FaMapMarkerAlt } from "react-icons/fa";
import { MdKeyboardArrowDown } from "react-icons/md";
import { HiMenu, HiX } from "react-icons/hi";
import icon from "../assets/logo.png";

const Header = () => {
  const [location, setLocation] = useState("Bengaluru");
  const [showDropdown, setShowDropdown] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLocationChange = (loc: string) => {
    setLocation(loc);
    setShowDropdown(false);
  };

  
   const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <header className="w-full z-50 fixed top-0 left-0">
      
      <div className="bg-red-600 text-white text-sm px-4 py-1 flex justify-end items-center gap-2">
        <FaPhoneAlt className="text-xs" />
        <span>+91 9010100300 | 7353100300</span>
      </div>

     
      <nav className="bg-black text-white px-4 py-3 flex justify-between items-center relative md:px-6">
        
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden text-white text-2xl"
          >
            {isMobileMenuOpen ? <HiX /> : <HiMenu />}
          </button>

          <Link to="/" className="flex items-center gap-2">
            <img src={icon} alt="Logo" className="w-22 h-7" />
          </Link>
        </div>

      
        <div className="hidden md:flex items-center gap-6 text-sm font-medium ml-auto">
          <Link to="/" className="hover:text-red-500">Home</Link>
          <Link to="/explore" className="hover:text-red-500">Explore</Link>

          
           <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center hover:text-red-500"
      >
        Company <MdKeyboardArrowDown />
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-2 bg-white text-black shadow-md rounded-md w-40 z-50">
          <Link
            to="/about"
            className="block px-4 py-2 hover:bg-gray-100"
            onClick={() => setIsOpen(false)}
          >
            About Us
          </Link>
          <Link
            to="/contact"
            className="block px-4 py-2 hover:bg-gray-100"
            onClick={() => setIsOpen(false)}
          >
            Contact
          </Link>
        </div>
      )}
    </div>
          <div className="relative">
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              className="border border-red-600 text-white px-3 py-1 rounded-md flex items-center gap-2 hover:bg-red-600 transition-colors"
            >
              <FaMapMarkerAlt />
              {location}
              <MdKeyboardArrowDown />
            </button>
            {showDropdown && (
              <div className="absolute right-0 mt-2 bg-white text-black rounded shadow z-50 w-40">
                {["Bengaluru", "Hyderabad", "Chennai", "Mumbai"].map((loc) => (
                  <div
                    key={loc}
                    onClick={() => handleLocationChange(loc)}
                    className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                  >
                    {loc}
                  </div>
                ))}
              </div>
            )}
          </div>

          
          <Link
            to="/auth"
            className="bg-white text-black border border-gray-300 px-4 py-1 rounded-md flex items-center gap-2 hover:bg-gray-100"
          >
            🔐 Login or Signup
          </Link>
        </div>

        
        <div className="md:hidden">
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            className="border border-red-600 text-white px-3 py-1 rounded-md flex items-center gap-2 hover:bg-red-600 transition-colors"
          >
            <FaMapMarkerAlt />
            {location}
            <MdKeyboardArrowDown />
          </button>
        </div>
      </nav>

      
      {showDropdown && (
        <div className="md:hidden px-4 mt-2 absolute right-4 bg-white text-black rounded shadow z-50 w-40">
          {["Bengaluru", "Hyderabad", "Chennai", "Mumbai"].map((loc) => (
            <div
              key={loc}
              onClick={() => handleLocationChange(loc)}
              className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
            >
              {loc}
            </div>
          ))}
        </div>
      )}

      
      <div
        className={`fixed top-0 left-0 h-full w-64 bg-black text-white z-40 transform ${
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        } transition-transform duration-300 ease-in-out md:hidden`}
      >
        <div className="px-6 py-4 flex justify-between items-center border-b border-gray-700">
          <Link to="/" className="flex items-center gap-2">
            <img src={icon} alt="Logo" className="w-6 h-6" />
          </Link>
          <button
            onClick={() => setIsMobileMenuOpen(false)}
            className="text-white text-2xl"
          >
            <HiX />
          </button>
        </div>
        <div className="flex flex-col p-4 gap-4 text-sm">
          <Link to="/" onClick={() => setIsMobileMenuOpen(false)} className="hover:text-red-500">Home</Link>
          <Link to="/explore" onClick={() => setIsMobileMenuOpen(false)} className="hover:text-red-500">Explore</Link>
          <Link to="/about" onClick={() => setIsMobileMenuOpen(false)} className="hover:text-red-500">About Us</Link>
          <Link to="/contact" onClick={() => setIsMobileMenuOpen(false)} className="hover:text-red-500">Contact</Link>
          <Link
            to="/auth"
            onClick={() => setIsMobileMenuOpen(false)}
            className="bg-white text-black border border-gray-300 px-4 py-1 rounded-md flex items-center gap-2 hover:bg-gray-100"
          >
            🔐 Login or Signup
          </Link>
        </div>
      </div>
    </header>
  );
};

export default Header;
