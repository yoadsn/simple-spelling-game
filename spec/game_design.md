# **Product Design Document: The Spelling Game**

Version: 1.0  
Status: Ready for Development  
Scope: Core Gameplay & Architecture

## **1\. Game Overview**

* **Concept:** A leveled, roguelike spelling game where users progress through increasing difficulties. The game focuses on self-improvement through a "diminishing returns" scoring economy that encourages tackling harder levels.  
* **Platform:** Mobile, Tablet, and Web (Responsive Design).  
* **Target Audience:** General audience (supports various languages and difficulty curves).  
* **State Management:**  
  * **Local Storage (Offline First):** The device owner holds the "Master State".  
  * **Multi-Profile:** The game supports multiple user profiles (Name only) on a single device.  
* **Localization (i18n):**  
  * **Interface:** All UI text must be loaded from translation files.  
  * **Content:** Word packs are language-agnostic.  
  * **Layout:** Must support **LTR** (Left-to-Right) and **RTL** (Right-to-Left) layouts dynamically based on the selected language (e.g., Hebrew vs. English).

## **2\. Core Gameplay Loop**

The game consists of a **Play** (a run), which contains **Levels**, which contain **Rounds**.

### **2.1 The Play Structure**

* **Progression:** Linear (Level 1 $\\rightarrow$ Level 10).  
* **Lives:** The user starts a Play with **5 Lives** (MaxLives).  
  * Lives are strictly drained on failure.    
  * **Game Over:** If Lives reach 0, the Play ends. The user must start a new Play from Level 1\.  
* **Level Completion:** To unlock the next level, the user must achieve **60%** (PassThreshold) "Perfect Scores" in the current level.  
  * **Retry:** If the threshold is not met, the user must retry the level at the cost of **1 Life**.

### **2.2 The Round (Word Lifecycle)**

Each level consists of **10 Rounds** (RoundsPerLevel). A round has three stages:

#### **Stage A: Presentation**

1. **Trigger:** Screen loads with a **"Ready"** button.  
2. **Action:** User taps "Ready". The target word is displayed.  
3. **Behavior (Easy Levels):** Word remains visible until the user manually taps "Hide/Next".  
4. **Behavior (Hard Levels):** Word is visible for a countdown (WordDisplaySeconds), then auto-hides.  
5. **Future Feature:** Audio-only presentation.

#### **Stage B: Input ("Get Spelling")**

1. **Interface:** Uses the **System Native Keyboard**.  
2. **Easy Mode Logic:**  
   * **Visuals:** Blank underscores (\_ \_ \_) indicate word length.  
   * **Blind Typing:** No visual feedback (colors/checks) is given during typing.  
   * **Submission:** Validation occurs only after the full word is submitted.  
3. **Hard Mode Logic:**  
   * **Visuals:** No blanks/hints. Empty input field.  
   * **Sudden Death:** Input is validated character-by-character.  
   * **Failure:** The round ends immediately upon the first incorrect keystroke.

#### **Stage C: Scoring & Feedback**

1. **Action:** System calculates the score (see Section 3).  
2. **Visuals:**  
   * Display Correct Word vs. User Input.  
   * Highlight errors (Red/Green text).  
   * Show Points Earned.

## **3\. Economy & Scoring Mathematics**

The economy uses a **Diminishing Returns** model to prevent point farming on easy levels.

### **3.1 The Pool**

* **Level Cap:** Each level has a lifetime pool of **10,000 Points** (LevelTotalPoints).  
* **Tracking:** The system tracks PointsEarnedSoFar for each level per user profile.

### **3.2 The Scoring Formula**

When a round starts, the potential score is calculated based on what is *left* in the pool.

1\. Calculate Potential (Max) Score for this Word:

$$\\text{RemainingPool} \= \\text{LevelTotalPoints} \- \\text{PointsEarnedSoFar}$$$$\\text{MaxWordScore} \= \\frac{(\\frac{\\text{RemainingPool}}{\\text{TotalWordsInLevel}})}{2}$$

Note: Dividing by 2 ensures the pool is never fully drained in a single run.  
2\. Calculate Actual Score (Easy Mode):

$$\\text{PenaltyPerMistake} \= \\frac{\\text{MaxWordScore}}{\\text{WordLength}}$$$$\\text{FinalScore} \= \\text{MaxWordScore} \- (\\text{MistakeCount} \\times \\text{PenaltyPerMistake})$$

(Min Score \= 0\)  
3\. Calculate Actual Score (Hard Mode):

$$\\text{FinalScore} \= \\text{MaxWordScore} \\times \\frac{\\text{LettersTypedCorrectly}}{\\text{WordLength}}$$

## **4\. UI/UX & Screen Flow**

1. **Splash Screen:**  
   * Logo display (SplashDuration).  
   * **User Select Modal:** List existing users or create "New User".  
2. **Main Menu:**  
   * **Play:** Starts the game loop.  
   * **Leaderboard:** Shows top 50 scores (Local history).  
   * **Settings:** Language selection.  
   * **Admin:** (Protected/Hidden) for config and uploads.  
3. **Game HUD (Heads-Up Display):**  
   * **Top Bar:** Level \#, Round \#/10, Lives Counter, Session Score.  
   * **Progress Viz:** A visual representation of previous levels (1-10) showing completion status (Gold/Silver/Partial).  
4. **Round Summary:**  
   * Brief overlay between words showing result.  
5. **Level Transition:**  
   * **Condition:** Round 10 complete \+ PassThreshold met.  
   * **Visual:** Congratulatory message \+ "Next Level" indicator.  
   * **Action:** Auto-hides and starts next level immediately.  
6. **Game Over:**  
   * **Condition:** Lives \= 0\.  
   * **Action:** Final Score summary $\\rightarrow$ Return to Main Menu.

## **5\. Configuration & Admin**

These parameters must be soft-coded (variables) to allow balancing.

| Parameter Key | Default Value | Description |
| :---- | :---- | :---- |
| MaxLevels | 10 | Total number of levels. |
| LevelTotalPoints | 10,000 | Lifetime point pool per level. |
| RoundsPerLevel | 10 | Number of words per level. |
| PassThreshold | 60% | % of Perfect scores required to advance. |
| MaxLives | 5 | Starting lives for a "Play". |
| WordDisplaySeconds | 3.0s | Timer for Hard Mode presentation. |
| LeaderboardSize | 50 | Max entries in local history. |

### **Content Management**

* **Word Packs:** Managed via JSON/CSV files.  
* **Structure:** \[Word String, Difficulty Integer (1-10)\].  
* **Admin Mode:** Allows uploading new packs and modifying the parameters above for testing.