
import { FaFacebookF, FaInstagram, FaLinkedinIn, FaHeart, FaPhoneAlt, FaEnvelope, FaMapMarkerAlt  } from "react-icons/fa";
import google from '../assets/play-store.svg'
import apple from '../assets/apple-store.svg'
import logo from '../assets/logo.png';

const Footer = () => {
  return (
    <footer className="bg-black text-white pt-10 pb-4">
      <div className="max-w-7xl mx-auto px-4">
        {/* Top Section */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-8">
          {/* Logo + App Download */}
          <div className="col-span-1 sm:col-span-2">
            <img 
              src={logo} 
              alt="Rentelo Logo" 
              className="w-32 mb-4"
            />
            <p className="mb-4">
              Download the app by clicking the link below :
            </p>
            <div className="flex flex-row gap-2">
              <a href="#"><img src={google} alt="Google Play" className="w-28" /></a>
              <a href="#"><img src={apple} alt="App Store" className="w-28" /></a>
            </div>
          </div>

          {/* Company */}
          <div>
            <h3 className="font-bold mb-3">Company</h3>
            <ul className="space-y-2 text-sm">
              <li><a href="#">About Us</a></li>
              <li><a href="#">Contact Us</a></li>
              <li><a href="#">Own a franchise in Company</a></li>
              <li><a href="#">Earn with us</a></li>
              <li><a href="#">Careers</a></li>
            </ul>
          </div>

          {/* Policies */}
          <div>
            <h3 className="font-bold mb-3">Policies</h3>
            <ul className="space-y-2 text-sm">
              <li><a href="#">FAQs</a></li>
              <li><a href="#">Privacy Policy</a></li>
              <li><a href="#">Bikes - Terms & Conditions</a></li>
              <li><a href="#">Bike Rental In Bangalore FAQs</a></li>
              <li><a href="#">Cars - Terms & Conditions</a></li>
            </ul>
          </div>

          {/* Blog */}
          <div>
            <h3 className="font-bold mb-3">Blog</h3>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-bold mb-3">Contact</h3>
            <ul className="space-y-3">
              <li className="flex items-center gap-3">
                <FaPhoneAlt className="text-sm" />
                <a href="tel:+919010100300">+91 9010100300</a>
              </li>
              <li className="flex items-center gap-3 ml-7">
                
                <a href="tel:+917353100300">+91 7353100300</a>
              </li>
              <li className="flex items-center gap-3">
                <FaEnvelope className="text-sm" />
                <a href="mailto:support@rentelo.in">support@rentelo.in</a>
              </li>
              <li className="flex items-start gap-3">
                 <FaMapMarkerAlt style={{ fontSize: "30px", marginTop: "2px", paddingTop:"5px", color: "white",borderBottom: "2px solid white", }} />
                <span>
                  Aariz Technologies Pvt Ltd (Rentelo), 1st Main Rd, Madiwala,<br />
                  Mayuri Nagar, BTM Layout 1, Bengaluru, Karnataka 560068.
                </span>
              </li>
            </ul>
          </div>

          {/* Social Media */}
          <div>
            <h3 className="font-bold mb-3">Social Media</h3>
            <div className="flex gap-3">
              <a href="#"><FaFacebookF /></a>
              <a href="#"><FaInstagram /></a>
              <a href="#"><FaLinkedinIn /></a>
            </div>
          </div>
        </div>

        {/* Middle Links */}
        <div className="mt-8 border-t border-gray-700 pt-6">
          <h4 className="font-bold mb-4">Bike & Car rental in Bengaluru</h4>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {[
              "Tariff For Honda Activa 5G In Bangalore", "TVS", "Bajaj", "Yamaha", "Suzuki", "KTM",
              "JAWA", "Kawasaki", "BMW", "Yezdi", "Royal Enfield", "Honda", "Hero", "Marathahalli",
              "Koramangala", "Whitefield", "HSR Layout", "Yelahanka", "Indiranagar", "Yeshwanthpur",
              "Bellandur", "BTM Layout", "Kumaraswamy Layout", "Kengeri", "Madiwala", "JP Nagar",
              "Electronic City", "Hennur", "Rajaji Nagar", "Hebbal", "Sarjapur Road", "Kamanahalli",
              "Bikes For Rent In Bangalore"
            ].map((link, index) => (
              <a key={index} href="#">{link}</a>
            ))}
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-8 flex flex-col sm:flex-row justify-between items-center text-sm text-gray-400">
          <p className="flex items-center gap-1">
            Made with <FaHeart className="text-red-500" /> in Bengaluru
          </p>
          <p>Copyright © AARIZ TECHNOLOGIES PRIVATE LIMITED. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
