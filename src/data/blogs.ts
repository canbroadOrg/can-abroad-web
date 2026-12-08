import type { BlogPost } from "@/types";

/**
 * Blog entries published on the existing CANBROAD website.
 *
 * NOTE: the old site shows placeholder dates (August-September 2017, before CANBROAD was
 * founded in 2021) and comment counts from its WordPress theme demo. These were deliberately
 * NOT carried over. The old site's blog-details page returns 404, so full article bodies are
 * not available - detail pages show the available excerpt and a clear "full article coming
 * soon" notice rather than invented content.
 */
export const blogPosts: BlogPost[] = [
  {
    slug: "benefits-of-studying-abroad",
    title: "The Benefits of Studying Abroad",
    excerpt:
      "Studying abroad offers numerous advantages, including cultural immersion, personal growth, and enhanced career prospects. Discover why studying abroad can be a life-changing experience.",
    image: {
      src: "/images/blogs/benefits-of-studying-abroad.jpg",
      alt: "A student holding a book, thinking about studying abroad",
    },
    category: "Study Abroad",
  },
  {
    slug: "how-to-choose-the-right-study-abroad-program",
    title: "How to Choose the Right Study Abroad Program",
    excerpt:
      "Selecting the perfect study abroad program can be overwhelming. Learn about key factors to consider when choosing a program that aligns with your academic goals and personal preferences.",
    image: {
      src: "/images/blogs/choose-the-right-program.jpg",
      alt: "A student with a laptop and coloured pencils planning her studies",
    },
    category: "Course Guidance",
  },
  {
    slug: "tips-for-a-successful-study-abroad-experience",
    title: "Tips for a Successful Study Abroad Experience",
    excerpt:
      "Maximize your study abroad experience with these helpful tips. From cultural immersion to academic success, discover how to make the most of your time studying abroad.",
    image: {
      src: "/images/blogs/successful-study-abroad-tips.jpg",
      alt: "A group of students in a classroom with a presentation screen",
    },
    category: "Student Life",
  },
  {
    slug: "navigating-cultural-differences-while-studying-abroad",
    title: "Navigating Cultural Differences While Studying Abroad",
    excerpt:
      "Living in a different country comes with its own set of cultural nuances. Learn how to navigate cultural differences and embrace new perspectives during your study abroad journey.",
    image: {
      src: "/images/blogs/navigating-cultural-differences.jpg",
      alt: "Rows of books on a library shelf",
    },
    category: "Student Life",
  },
  {
    slug: "financial-planning-for-study-abroad",
    title: "Financial Planning for Study Abroad",
    excerpt:
      "Learn about effective financial planning strategies to make studying abroad more affordable. Discover scholarships, grants, and budgeting tips to support your international education.",
    image: {
      src: "/images/blogs/financial-planning.jpg",
      alt: "Two graduates in caps holding rolled certificates",
    },
    category: "Planning",
  },
];

export function getBlogPost(slug: string) {
  return blogPosts.find((p) => p.slug === slug);
}
