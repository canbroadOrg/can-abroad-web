import type { Service } from "@/types";

/** Service names and descriptions are taken verbatim from the existing CANBROAD website. */
export const services: Service[] = [
  {
    slug: "course-advice",
    title: "Course Advice",
    shortTitle: "Course Advice",
    description:
      "Canbroad is a leading educational service provider that offers an exceptional Course Advice service to students. With a team of experienced academic advisors, Canbroad aims to assist students in making informed decisions about their academic journey.",
    image: {
      src: "/images/services/course-advice.jpg",
      alt: "Illustration of an adviser presenting course options to a student",
    },
  },
  {
    slug: "study-abroad-counselling",
    title: "Study Abroad Counselling",
    shortTitle: "Study Abroad Counselling",
    description:
      "Study Abroad Counselling is a comprehensive service offered by Canbroad, a trusted educational consultancy. The Study Abroad Counselling service is designed to assist students in exploring international education opportunities and navigating the complex process of studying abroad.",
    image: {
      src: "/images/services/study-abroad-counselling.jpg",
      alt: "Illustration of a counsellor talking with a student at a desk",
    },
  },
  {
    slug: "university-application-processing",
    title: "University / College Application Processing",
    shortTitle: "Application Processing",
    description:
      "Canbroad offers a comprehensive College Application Processing service to support students in their journey towards higher education. With a dedicated team of experienced professionals, Canbroad aims to simplify and streamline the college application process, ensuring that students can focus on their academic goals with confidence.",
    image: {
      src: "/images/services/university-application-processing.jpg",
      alt: "Illustration of a laptop, books and stationery for university applications",
    },
  },
  {
    slug: "visa-application-assistance",
    title: "Visa Application Assistance",
    shortTitle: "Visa Assistance",
    description:
      "Canbroad offers comprehensive Visa Application Assistance services to support students and individuals in their pursuit of studying or working abroad. Navigating the visa application process can be complex and overwhelming, but Canbroad's experienced team is dedicated to providing guidance and expertise to ensure a smooth and successful visa application experience.",
    image: {
      src: "/images/services/visa-application-assistance.jpg",
      alt: "Illustration of a globe, passports and travel documents",
    },
  },
  {
    slug: "accommodation-assistance",
    title: "Accommodation Assistance",
    shortTitle: "Accommodation",
    description:
      "Canbroad offers Accommodation Assistance services for students and individuals planning to study or work abroad, providing expert support in finding comfortable and convenient housing.",
    image: {
      src: "/images/services/accommodation-assistance.jpg",
      alt: "Illustration of students living together in shared student accommodation",
    },
  },
];

export function getService(slug: string) {
  return services.find((s) => s.slug === slug);
}
