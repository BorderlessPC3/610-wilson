/** Capas das 5 categorias oficiais. */
export const categoryCovers: Record<string, string> = {
  sports: "/covers/quiz-sports.jpg",
  politics: "/covers/quiz-politics.jpg",
  math: "/covers/quiz-math.jpg",
  geography: "/covers/quiz-geography.jpg",
  history: "/covers/quiz-history.jpg",
};

export function coverFor(categoryId: string, fallbackColor = "#0d8f7c"): string {
  const img = categoryCovers[categoryId];
  if (img) return `url(${img}) center/cover no-repeat`;
  return `linear-gradient(145deg, ${fallbackColor}, #071018)`;
}
