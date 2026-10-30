import type { GameData } from "./types.js";

/** A small sample game (6 categories x 5 clues per round) for testing and demos. */
export const sampleGame: GameData = {
  rounds: [
    {
      name: "Jeopardy!",
      categories: [
        {
          title: "U.S. Presidents",
          clues: [
            { clue: "He was the first President of the United States.", response: "George Washington", alternates: ["Washington"] },
            { clue: "This president issued the Emancipation Proclamation.", response: "Abraham Lincoln", alternates: ["Lincoln"] },
            { clue: "The only president elected to four terms.", response: "Franklin D. Roosevelt", alternates: ["FDR", "Franklin Roosevelt"] },
            { clue: "He was president during the Louisiana Purchase.", response: "Thomas Jefferson", alternates: ["Jefferson"] },
            { clue: "The only president to serve two non-consecutive terms before 2025.", response: "Grover Cleveland", alternates: ["Cleveland"] },
          ],
        },
        {
          title: "Science",
          clues: [
            { clue: "H2O is the chemical formula for this.", response: "Water" },
            { clue: "This planet is known as the Red Planet.", response: "Mars" },
            { clue: "The powerhouse of the cell.", response: "Mitochondria", alternates: ["Mitochondrion"] },
            { clue: "Its atomic number is 79.", response: "Gold" },
            { clue: "This scientist proposed the three laws of motion.", response: "Isaac Newton", alternates: ["Newton"] },
          ],
        },
        {
          title: "World Capitals",
          clues: [
            { clue: "The capital of France.", response: "Paris" },
            { clue: "The capital of Japan.", response: "Tokyo" },
            { clue: "The capital of Australia.", response: "Canberra" },
            { clue: "The capital of Canada.", response: "Ottawa" },
            { clue: "The capital of Turkey.", response: "Ankara" },
          ],
        },
        {
          title: "Literature",
          clues: [
            { clue: "He wrote \"Romeo and Juliet.\"", response: "William Shakespeare", alternates: ["Shakespeare"] },
            { clue: "Author of \"1984.\"", response: "George Orwell", alternates: ["Orwell"] },
            { clue: "The white whale in Melville's novel.", response: "Moby Dick", alternates: ["Moby-Dick"] },
            { clue: "Jane Austen novel featuring Elizabeth Bennet.", response: "Pride and Prejudice" },
            { clue: "He wrote \"War and Peace.\"", response: "Leo Tolstoy", alternates: ["Tolstoy"] },
          ],
        },
        {
          title: "Sports",
          clues: [
            { clue: "Number of players per side on a soccer field.", response: "11", alternates: ["eleven"] },
            { clue: "The Stanley Cup is awarded in this sport.", response: "Hockey", alternates: ["Ice hockey"] },
            { clue: "A perfect score in bowling.", response: "300" },
            { clue: "This country has won the most FIFA World Cups.", response: "Brazil" },
            { clue: "Tennis term for a score of zero.", response: "Love" },
          ],
        },
        {
          title: "Computers",
          clues: [
            { clue: "The \"brain\" of the computer, abbreviated.", response: "CPU", alternates: ["Central Processing Unit"] },
            { clue: "8 bits make one of these.", response: "Byte" },
            { clue: "This language adds static types to JavaScript.", response: "TypeScript" },
            { clue: "LIFO data structure.", response: "Stack" },
            { clue: "She is often called the first computer programmer.", response: "Ada Lovelace", alternates: ["Lovelace"] },
          ],
        },
      ],
    },
    {
      name: "Double Jeopardy!",
      categories: [
        {
          title: "Geography",
          clues: [
            { clue: "The longest river in the world.", response: "Nile" },
            { clue: "The largest ocean.", response: "Pacific Ocean", alternates: ["Pacific"] },
            { clue: "The tallest mountain on Earth.", response: "Mount Everest", alternates: ["Everest"] },
            { clue: "The largest desert (hot) in the world.", response: "Sahara" },
            { clue: "The smallest country in the world.", response: "Vatican City", alternates: ["Vatican"] },
          ],
        },
        {
          title: "History",
          clues: [
            { clue: "Year the Declaration of Independence was signed.", response: "1776" },
            { clue: "The ship that sank in 1912 after hitting an iceberg.", response: "Titanic" },
            { clue: "Wall that fell in 1989.", response: "Berlin Wall" },
            { clue: "First person to walk on the moon.", response: "Neil Armstrong", alternates: ["Armstrong"] },
            { clue: "Empire ruled by Genghis Khan.", response: "Mongol Empire", alternates: ["Mongols", "Mongolian Empire"] },
          ],
        },
        {
          title: "Math",
          clues: [
            { clue: "The square root of 144.", response: "12", alternates: ["twelve"] },
            { clue: "A polygon with eight sides.", response: "Octagon" },
            { clue: "The value of pi to two decimal places.", response: "3.14" },
            { clue: "A triangle with all sides equal.", response: "Equilateral triangle", alternates: ["Equilateral"] },
            { clue: "The only even prime number.", response: "2", alternates: ["two"] },
          ],
        },
        {
          title: "Music",
          clues: [
            { clue: "Number of keys on a standard piano.", response: "88" },
            { clue: "Composer of the \"Moonlight Sonata.\"", response: "Ludwig van Beethoven", alternates: ["Beethoven"] },
            { clue: "The \"King of Pop.\"", response: "Michael Jackson" },
            { clue: "Instrument with pedals, strings and hammers.", response: "Piano" },
            { clue: "Liverpool band with John, Paul, George and Ringo.", response: "The Beatles", alternates: ["Beatles"] },
          ],
        },
        {
          title: "Animals",
          clues: [
            { clue: "The largest mammal.", response: "Blue whale" },
            { clue: "A group of lions.", response: "Pride" },
            { clue: "The fastest land animal.", response: "Cheetah" },
            { clue: "Only mammal capable of true flight.", response: "Bat" },
            { clue: "Bird that is the national symbol of the U.S.", response: "Bald eagle" },
          ],
        },
        {
          title: "Food",
          clues: [
            { clue: "Main ingredient in guacamole.", response: "Avocado" },
            { clue: "Italian dish of layered pasta sheets.", response: "Lasagna", alternates: ["Lasagne"] },
            { clue: "Japanese dish of vinegared rice and fish.", response: "Sushi" },
            { clue: "Spice derived from the crocus flower.", response: "Saffron" },
            { clue: "French delicacy of cooked land snails.", response: "Escargot" },
          ],
        },
      ],
    },
  ],
  final: {
    category: "Famous Scientists",
    clue: "His 1905 \"miracle year\" papers included special relativity and the photoelectric effect.",
    response: "Albert Einstein",
    alternates: ["Einstein"],
  },
};
