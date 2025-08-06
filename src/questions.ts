import fs from "fs";
import path from "path";
import csv from "csv-parser";

export interface Question {
  category: string;
  points: number;
  question: string;
  answer: string;
  dailyDouble: boolean;
  answered?: boolean | "current";
}

export interface CategoryData {
  name: string;
  questions: Question[];
}

export class QuestionsService {
  private questions: Question[] = [];
  private categories: CategoryData[] = [];

  async loadQuestions(): Promise<void> {
    return new Promise((resolve, reject) => {
      const csvPath = path.join(__dirname, "../public/questions.csv");
      const results: Question[] = [];

      fs.createReadStream(csvPath)
        .pipe(csv())
        .on("data", (data) => {
          // CSV headers: Categories,Points,Question,Answer,DailyDouble
          results.push({
            category: data.Categories,
            points: parseInt(data.Points),
            question: data.Question,
            answer: data.Answer,
            dailyDouble: data.DailyDouble?.toUpperCase() === "TRUE",
            answered: false,
          });
        })
        .on("end", () => {
          this.questions = results;
          this.organizeByCategories();
          console.log(`Loaded ${results.length} questions from CSV`);
          resolve();
        })
        .on("error", (error) => {
          console.error("Error reading CSV file:", error);
          reject(error);
        });
    });
  }

  private organizeByCategories(): void {
    const categoryMap = new Map<string, Question[]>();

    this.questions.forEach((question) => {
      if (!categoryMap.has(question.category)) {
        categoryMap.set(question.category, []);
      }
      categoryMap.get(question.category)!.push(question);
    });

    this.categories = Array.from(categoryMap.entries()).map(
      ([name, questions]) => ({
        name,
        questions: questions.sort((a, b) => a.points - b.points),
      })
    );
  }

  getCategories(): CategoryData[] {
    return this.categories;
  }

  getQuestion(category: string, points: number): Question | undefined {
    return this.questions.find(
      (q) => q.category === category && q.points === points
    );
  }

  markQuestionAnswered(category: string, points: number): void {
    const question = this.getQuestion(category, points);
    if (question) {
      question.answered = true;
    }
  }

  resetAllQuestions(): void {
    this.questions.forEach((question) => {
      question.answered = false;
    });
  }

  getBoardData() {
    return {
      categories: this.categories.map((cat) => ({
        name: cat.name,
        questions: cat.questions.map((q) => ({
          points: q.points,
          answered: q.answered || false,
          dailyDouble: q.dailyDouble,
        })),
      })),
    };
  }

  getCurrentQuestion(): Question | null {
    return this.questions.find((q) => q.answered === "current") || null;
  }

  setCurrentQuestion(category: string, points: number): Question | null {
    // Clear any previous current question
    this.questions.forEach((q) => {
      if (q.answered === "current") q.answered = false;
    });

    // Set the new current question
    const question = this.getQuestion(category, points);
    if (question && !question.answered) {
      (question as any).answered = "current";
      return question;
    }
    return null;
  }

  clearCurrentQuestion(): void {
    this.questions.forEach((q) => {
      if (q.answered === "current") q.answered = false;
    });
  }
}
