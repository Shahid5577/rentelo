import  { useState } from "react";
import { Accordion, AccordionSummary, AccordionDetails } from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import StarIcon from "@mui/icons-material/Star";
import Image2 from '../assets/anjali.png'
import Image1 from '../assets/customer-centric.png'

// Review data
const reviews = [
  {
    name: "Raju Vallapu",
    title: "Awesome customer service",
    text: `Awesome customer service and timely response for every query. Special mention for rentelo for his helping and polite nature towards customer. Would highly recommend Rentelo to everyone in need of two wheelers in Bangalore. Very much satisfied and happy customer!`,
    img: Image1,
  },
  {
    name: "Ashish Rao",
    title: "The service was absolutely amazing..",
    text: `The service was absolutely amazing. The vehicle was really useful and the customer support is equally great. Will surely book through Rentelo again.`,
    img: Image2,
  },
  {
    name: "Raju Vallapu",
    title: "I was satisfied from my end.",
    text: `I don't know what happened from others. It was my first experience, I took bike from this end. Bike condition was fine. Those bikes are new ones. I was satisfied from my end.`,
    img: Image2,
  },
];

// FAQ data
const faqs = [
  {
    question: "What documents are required?",
    answer: `Original Hard Copy of Driving License or Passport need to submit as a security measure. This helps ensure the validity and authenticity of the booking.`,
  },
  {
    question: "What is the cancellation Policy?",
    answer: `Cancellation due to documents issue - No Questions Asked Full Refund.

Cancellation before 60 mins - No Questions Asked Full Refund.

Cancellation After Pickup Time - No Refund

Cancellation After Pickup Time - Refund on the Pro data bases minus GST.

Cancellation No Show - No Refund.`,
  },
  {
    question: "What is the Damage Policy?",
    answer: `Customer has to pay for any damages to, loss of, or any theft regardless of the cause or fault will be paid at Market Price.

It's Customer's complete responsibility to take the video or picture of the vehicle at the time of pickup.

Apart from the existing damages and scratches, Insurance will not be claimed for damages and scratches.

Any charges exceeding Rs:20000 will be claimed from the Insurance for vehicles under 200CC.

Inactive days during the repair period shall be charged at 50% of the day rental amount.`,
  },
  {
    question: "What is the Delay Charges?",
    answer: `We understand Bangalore traffic. So we give one hour grace timing. After one hour it will be one complete day charge as per the vehicle.`,
  },
];

export default function ReviewsAndFAQ() {
  const [expanded, setExpanded] = useState<string | false>(false);

  const handleChange = (panel: string) => (_: any, isExpanded: boolean) => {
    setExpanded(isExpanded ? panel : false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-12 mt-14 mb-14">
      {/* Reviews Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
        {reviews.map((review, idx) => (
          <div
            key={idx}
            className="bg-white shadow rounded-lg p-6 border hover:shadow-lg transition text-center"
          >
            <img
              src={review.img}
              alt={review.name}
              className="w-20 h-20 rounded-full object-cover mx-auto mb-3"
            />
            <h4 className="font-semibold">{review.name}</h4>
            <div className="flex justify-center text-yellow-500 my-1">
              {[...Array(5)].map((_, i) => (
                <StarIcon key={i} fontSize="small" />
              ))}
            </div>
            <h5 className="font-bold mb-2">{review.title}</h5>
            <p className="text-gray-600 text-sm">{review.text}</p>
          </div>
        ))}
      </div>

      {/* FAQ Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start pt-8">
        {/* Left Column */}
        <div>
          <h2 className="text-2xl font-bold mb-2">FAQ's</h2>
          <p className="text-gray-500 text-sm">
            Get answers to commonly asked questions <br></br>about Rentelo's bike rental services.
          </p>
        </div>

        {/* Right Column */}
        <div>
          {faqs.map((faq, index) => (
            <Accordion
              key={index}
              expanded={expanded === `panel${index}`}
              onChange={handleChange(`panel${index}`)}
              sx={{ boxShadow: "none", borderBottom: "1px solid #eee" }}
            >
              <AccordionSummary
                expandIcon={<ExpandMoreIcon sx={{ color: "red" }} />}
              >
                <span className="font-semibold">{faq.question}</span>
              </AccordionSummary>
              <AccordionDetails>
                <p className="whitespace-pre-line text-gray-700 text-sm leading-snug">{faq.answer}</p>
              </AccordionDetails>
            </Accordion>
          ))}
        </div>
      </div>
    </div>
  );
}
