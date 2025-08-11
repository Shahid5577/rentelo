


import googlePlayImg from "../assets/play-store.svg"; // replace with your actual image path
import appStoreImg from "../assets/apple-store.svg"; // replace with your actual image path
import journey1 from "../assets/happy-customers.png"; // replace with actual images
import journey2 from "../assets/reviews.png";
import journey3 from "../assets/km-travelled.png";
import journey4 from "../assets/banglore-location.png";

const JourneySection = () => {
  const stats = [
    {
      img: journey1,
      title: "1 Million+",
      text: "Happy Customers",
    },
    {
      img: journey2,
      title: "4.1/5",
      text: "with over 200k+ Reviews",
    },
    {
      img: journey3,
      title: "50+ Million",
      text: "KM Travelled",
    },
    {
      img: journey4,
      title: "10+ location",
      text: "in Bangalore",
    },
  ];

  return (
    <div className="w-full">
      {/* Top Stats Section */}
      <div className="max-w-7xl mx-auto px-4 pb-14">
        <h2 className="text-2xl font-bold mb-8">Our Journey so far</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
          {stats.map((item, index) => (
            <div key={index} className="text-center sm:text-left">
              <img
                src={item.img}
                alt={item.title}
                className="w-full h-48 object-cover rounded-lg mb-3"
              />
              <p className="font-bold inline">{item.title}</p>{" "}
              <span className="text-gray-600">{item.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Download App Section */}
      <div
        className="mt-12 py-12 text-center bg-no-repeat bg-center bg-cover"
        style={{ backgroundImage: "url('/city-bg.png')" }} // replace with actual background image
      >
        <h3 className="text-xl sm:text-2xl font-bold mb-6">
          Experience hassle-free riding, download Rentelo app now!
        </h3>
        <div className="flex justify-center gap-4 pb-14 mb-10">
          <img src={googlePlayImg} alt="Google Play" className="h-12" />
          <img src={appStoreImg} alt="App Store" className="h-12" />
        </div>
      </div>
    </div>
  );
};

export default JourneySection;
