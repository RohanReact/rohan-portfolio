export const profile = {
  name: "Rohan Misal",
  role: "Full stack developer",
  location: "Pune, India",
  availability: "Open to remote",
  email: "rohan.openforwork@gmail.com",
  linkedin: "https://www.linkedin.com/in/rohan-misal-b48118222",
  github: "https://github.com/Rohanmisal",
  summary:
    "I'm Rohan, a full stack developer with 2+ years shipping React on live products. I take a feature from the interface through the API to a production deploy, and I review what AI tools produce before it ships.",
};

export const showcase = [
  {
    name: "CBT Studio",
    url: "https://cbtstudio-production.up.railway.app/",
    viz: "exam" as const,
    summary:
      "A SaaS that turns an exam question-paper PDF into a timed computer-based test, with a palette, mark-for-review, submit, and instant scoring.",
    tags: ["React", "TypeScript", "Node.js", "PDF.js", "Railway"],
  },
  {
    name: "WhatNext AI",
    url: "https://whatnextai.vercel.app",
    viz: "paths" as const,
    summary:
      "A person describes a situation and gets three paths, easy, medium, and advanced, each with steps, a timeline, and the tools to start.",
    tags: ["React", "TypeScript", "Supabase", "LLM"],
  },
  {
    name: "Vesta",
    url: "",
    viz: "network" as const,
    summary:
      "A quality-assurance platform I have worked on since March 2024, from the React interface through REST APIs, including production deploys on Azure.",
    tags: ["SDE-II", "React", "REST API", "Azure"],
  },
];

export const roles = [
  { title: "SDE-II", dates: "Jul 2026 — Present" },
  { title: "SDE-I", dates: "Jul 2024 — Jul 2026" },
  { title: "Intern", dates: "Mar 2024 — Jun 2024" },
];
