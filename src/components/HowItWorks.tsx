import React from "react";
import Step1Icon from "../assets/step1.svg";
import Step2Icon from "../assets/step2.svg";
import Step3Icon from "../assets/step3.svg";
import RidersImage from "../assets/works.png"; // your image

interface Step {
  icon: string;
  title: string;
  description: string;
}

const steps: Step[] = [
  {
    icon: Step1Icon,
    title: "Explore and select",
    description:
      "Choose from our wide range of bikes, select the pickup and return dates and locations that suit you best."
  },
  {
    icon: Step2Icon,
    title: "Book and confirm",
    description:
      "Book your desired bike with just a few clicks and receive an instant confirmation via email or SMS."
  },
  {
    icon: Step3Icon,
    title: "Experience a hassle-free ride.",
    description:
      "Pick up your bike at the designated location and enjoy your premium driving experience with our top-quality service."
  }
];

const HowItWorks: React.FC = () => {
  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 mt-14">
        
        {/* Row 1: Heading + Paragraph */}
        <div className="text-start mb-16">
          <h2 className="text-2xl font-bold mb-4">How Rentelo works?</h2>
          <p className="text-gray-700 max-w-2xl text-sm text-start">
            Renting a two wheeler in Bangalore has never been easier. Our streamlined process
            makes it simple for you to book and confirm your vehicle of choice online.
          </p>
        </div>

        {/* Row 2: Steps + Image */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          
          {/* LEFT: Steps */}
          <div className="relative">
            <div className="absolute left-6 top-14 bottom-14 border-l-2 border-dashed border-gray-300 z-0"></div>
            <div className="space-y-6 lg:-mr-36">
              {steps.map((step, idx) => (
                <div
                  key={idx}
                  className="relative flex items-start bg-white p-5 rounded-xl shadow-sm border border-gray-200 z-10"
                >
                  <img src={step.icon} alt={step.title} className="w-12 h-12 flex-shrink-0" />
                  <div className="ml-4">
                    <h3 className="font-bold text-lg">{step.title}</h3>
                    <p className="text-gray-600">{step.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT: Big Image */}
          <div className="flex justify-center lg:justify-end">
            <div className="rounded-xl overflow-hidden w-full max-w-[750px]">
              <img
                src={RidersImage}
                alt="Happy riders"
                className="w-full h-auto object-cover max-h-[650px] z-0"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
