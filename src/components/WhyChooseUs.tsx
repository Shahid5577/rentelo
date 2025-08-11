
import React from "react";
import SupportIcon from "../assets/support.svg";
import DepositIcon from "../assets/deposit.svg";
import RefundIcon from "../assets/refund.svg";

interface Feature {
  icon: string;
  title: string;
  description: string;
}

const features: Feature[] = [
  {
    icon: SupportIcon,
    title: "24/7 Customer Support",
    description: "Our support team is available round the clock to assist customers."
  },
  {
    icon: DepositIcon,
    title: "No Security Deposit",
    description: "Rent a bike without paying any security deposit upfront."
  },
  {
    icon: RefundIcon,
    title: "No questions asked refund",
    description: "We ensure customers receive full refund without any questions asked."
  }
];

const WhyChooseUs: React.FC = () => {
  return (
    <section className="bg-[#FAFAFA] py-12">
      <div className="max-w-7xl mx-auto px-4 mt-14">
        <h2 className="text-2xl font-bold mb-4">
          You Made the Right Choice.
        </h2>
        <p className="text-gray-800 leading-relaxed mb-12 max-w-4xl">
          Rentelo was founded with a mission to make bike rentals easy and address India‘s
          growing urban mobility challenges. What began in 2021 with just 20 bikes at a
          single location has now grown into a thriving fleet of over 2,000 bikes across
          8 locations in Bangalore. We are proud to offer reliable, hassle-free rental
          services that empower thousands of commuters with a convenient and affordable
          way to get around the city.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-10 mb-14">
          {features.map((feature, index) => (
            <div key={index} className="flex flex-col items-start space-y-3">
              <img src={feature.icon} alt={feature.title} className="w-14 h-14" />
              <h3 className="text-lg font-bold">{feature.title}</h3>
              <p className="text-gray-700 max-w-xs">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default WhyChooseUs;
