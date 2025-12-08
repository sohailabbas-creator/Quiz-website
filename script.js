const questions = [
    {
        question: "What is 5 + 3?",
        options: ["6", "7", "8", "9"],
        answer: 2  // Index of correct answer (0-based)
    },
    {
        question: "Which is the largest ocean?",
        options: ["Atlantic", "Indian", "Arctic", "Pacific"],
        answer: 3
    },
    {
        question: "How many legs does a spider have?",
        options: ["6", "8", "10", "12"],
        answer: 1
    },
    {
        question: "What color is the sky on a clear day?",
        options: ["Green", "Blue", "Red", "Yellow"],
        answer: 1
    },
    {
        question: "What is 10 - 4?",
        options: ["4", "5", "6", "7"],
        answer: 2
    }
];

let currentQuestionIndex = 0;
let score = 0;

const questionEl = document.getElementById('question');
const optionsEl = document.getElementById('options');
const resultsEl = document.getElementById('results');
const scoreEl = document.getElementById('score');
const restartBtn = document.getElementById('restart-btn');

function loadQuestion() {
    const currentQuestion = questions[currentQuestionIndex];
    questionEl.textContent = currentQuestion.question;
    const optionBtns = optionsEl.querySelectorAll('.option-btn');
    optionBtns.forEach((btn, index) => {
        btn.textContent = currentQuestion.options[index];
        btn.onclick = () => selectAnswer(index);
    });
}

function selectAnswer(selectedIndex) {
    const currentQuestion = questions[currentQuestionIndex];
    if (selectedIndex === currentQuestion.answer) {
        score++;
    }
    currentQuestionIndex++;
    if (currentQuestionIndex < questions.length) {
        loadQuestion();
    } else {
        showResults();
    }
}

function showResults() {
    document.getElementById('question-container').style.display = 'none';
    resultsEl.style.display = 'block';
    scoreEl.textContent = `Your score: ${score} out of ${questions.length}`;
}

restartBtn.onclick = () => {
    currentQuestionIndex = 0;
    score = 0;
    resultsEl.style.display = 'none';
    document.getElementById('question-container').style.display = 'block';
    loadQuestion();
};

// Initialize the quiz
loadQuestion();