# **System Architecture: The Spelling Game**

Version: 3.1  
Pattern: Hexagonal Architecture (Ports & Adapters)  
Constraint: Browser-based, Offline-first, No Server.  
Tech Stack: React, TypeScript, Vite, Tailwind, Dexie.js.

## **1\. High-Level Concept**

The system is built as a **standalone Core Domain** that contains all game rules, scoring math, and curriculum logic. This core is surrounded by **Adapters** that handle user input (UI) and data persistence (Storage).

This separation ensures that *how the game looks* (UI) and *where data is saved* (Storage) can change without touching *how the game is played* (Domain).

## **2\. Layer 1: The Core Domain (The "Brain")**

*Pure JavaScript/TypeScript. No React, No DOM, No LocalStorage references.*

### **2.1 Entities (The State)**

These are the data structures representing the game reality.

* **UserProfile:** id, name, lifetimeStats (Total points earned across all plays).  
* **PlaySession:** currentLives, currentLevelIndex, sessionScore.  
* **LevelState:** targetWords (queue), currentWordIndex, pointsPool.  
* **RoundState:** status (Presenting/Input/Summary), userInput, feedback.

### **2.2 Domain Services (The Logic)**

#### **A. The Game Loop (State Machine)**

Controls the flow. It forbids illegal moves (e.g., you cannot submit a word if the game is in "Summary" mode).

* *States:* IDLE \-\> LEVEL\_INTRO \-\> ROUND\_ACTIVE \-\> ROUND\_FEEDBACK \-\> LEVEL\_SUMMARY \-\> GAME\_OVER.

#### **B. Level Director (Curriculum Logic)**

*Responsibility:* Sets up the stage. This is a high-volatility area.

* **Input:** User's current skill level (derived from history) \+ Raw Word Pack.  
* **Logic:**  
  1. Selects specific words for the level (Random? Adaptive? Spaced Repetition?).  
  2. Calculates the LevelTotalPoints pool based on configuration.  
  3. Determines TimeLimits for Hard Mode.

#### **C. Scoring Engine (Economy)**

*Responsibility:* Pure math.

* **Input:** RemainingPool, WordLength, Mistakes, Mode (Easy/Hard).  
* **Output:** ScoreResult.  
* Calculates the "Diminishing Returns" based on the user's *lifetime* interaction with this level.

#### **D. Input Validator**

* **Easy Mode:** Checks full string equality on submission.  
* **Hard Mode:** Checks character-at-index equality on keypress.

## **3\. Layer 2: The User Interface Layer (The "Face")**

Technology: React \+ Tailwind CSS.  
Responsibility: Visualizes the Domain State and captures user intents.

### **3.1 Tech Stack Decisions**

* **Framework:** **React 18+**. Functional components with Hooks.  
* **State Binding:** **Zustand**. Used to create a thin store that holds the GameEngine instance and triggers re-renders when the engine emits a change event.  
* **Animation:** **Tailwind CSS Transitions** \+ animate-pulse/animate-bounce classes. No heavy graphics engine needed.

### **3.2 View Components (Dumb UI)**

* **HUDView:** Renders lives, score, and level progress.  
* **VirtualKeyboard / InputField:** Captures keystrokes.  
* **FeedbackOverlay:** Flashes Green/Red based on validator result.  
* **Layout Container:** Uses Tailwind's **Logical Properties** (e.g., ps-4 instead of pl-4) to support LTR and RTL automatically.

### **3.3 View Model / Presenter (The Connector)**

* **State Projection:** Converts the complex Domain State into simple props for the UI.  
* **Intent Mapping:** Converts UI events (onClick, onKeyPress) into Domain Commands.

## **4\. Layer 3: Infrastructure & Adapters (The "Tools")**

*Code that touches the browser API.*

### **4.1 Persistence Adapter (Repository)**

* **Technology:** **Dexie.js**.  
* **Why:** A minimal, robust wrapper for **IndexedDB**. It provides a clean Promise-based API, strict TypeScript support, and migrations (essential for game updates).

### **4.2 Content Adapter (Word Packs)**

* **Responsibility:** Fetches and parses the raw data.  
* **Implementation:** Dynamic import() of JSON files based on the requested locale.

### **4.3 I18n Adapter**

* **Technology:** **react-i18next** (with i18next).  
* **Implementation:** Configures document.dir on language change to handle RTL vs LTR.

## **5\. Technical Stack Summary**

| Component | Choice | Reason |
| :---- | :---- | :---- |
| **Build Tool** | **Vite** | Fast HMR, optimized production builds, team familiarity. |
| **Core Language** | **TypeScript** | Strict typing is critical for the complexity of the Scoring Engine and State Machine. |
| **UI Library** | **React** | Component-based structure fits the "HUD \+ Game Board" layout perfectly. |
| **Styling** | **Tailwind CSS** | Utility-first. Handles RTL via "Logical Properties" without code duplication. |
| **State Management** | **Zustand** | Minimal boilerplate. connects the "Class-based Core" to "Functional React" easily. |
| **Database** | **Dexie.js** | Best-in-class wrapper for IndexedDB. Simple API, supports complex queries for Leaderboards. |
| **Internationalization** | **react-i18next** | Robust, handles directionality, widely supported. |
| **Testing** | **Vitest** | Native Vite integration, fast execution for unit testing the Core Domain. |

## **6\. Project Structure (File Tree)**

/src  
  /core            \<-- PURE JS/TS (No React)  
    /engine        \<-- Game Loop, State Machine  
    /scoring       \<-- Math formulas  
    /level         \<-- Level Director, Generators  
    /types         \<-- Shared interfaces  
  /adapters        \<-- BRIDGE  
    /storage       \<-- Dexie.js database definition  
    /i18n          \<-- i18next configuration  
    /content       \<-- Word pack loaders  
  /ui              \<-- REACT & TAILWIND  
    /components    \<-- Buttons, Inputs, Modals  
    /screens       \<-- MainMenu, GameScreen, Summary  
    /hooks         \<-- useGameLoop, useScore  
  /assets  
    /locales       \<-- JSON translation files  
    /wordpacks     \<-- Game content JSONs

## **7\. Database Schema (Dexie.js)**

We define the stores to handle the offline-first requirements.  
Note: \++ denotes auto-increment, & denotes unique constraint.

### **7.1 Table: profiles**

Stores the players who use this device.

interface ProfileEntity {  
  id?: number;      // Auto-increment Key  
  name: string;     // Display Name  
  createdAt: number; // Timestamp  
  // settings: { ... } // Optional: specific user settings like 'hardModeDefault'  
}  
// Dexie Definition: '++id, \&name'

### **7.2 Table: level\_tracking**

**Critical:** This tracks the "Diminishing Returns" pool. Before a level starts, we query this to see how many points are left in the pool (10,000 \- pointsEarned).

interface LevelTrackingEntity {  
  id?: number;  
  userId: number;       // FK to profiles.id  
  levelId: number;      // 1 through 10  
  pointsEarned: number; // Accumulates over time. Capped at 10,000.  
  status: 'locked' | 'unlocked' | 'gold';  
}  
// Dexie Definition: '++id, \[userId+levelId\]'  
// Compound index \[userId+levelId\] allows instant lookup:  
// db.level\_tracking.where('\[userId+levelId\]').equals(\[1, 5\]).first()

### **7.3 Table: scores**

Used strictly for the Leaderboard and History.

interface ScoreEntity {  
  id?: number;  
  userId: number;       // FK to profiles.id  
  totalScore: number;   // Final score of the run  
  maxLevel: number;     // e.g., Died at Level 7  
  playedAt: number;     // Timestamp  
}  
// Dexie Definition: '++id, userId, totalScore'  
// Index on 'totalScore' allows fast "Top 50" queries:  
// db.scores.orderBy('totalScore').reverse().limit(50).toArray()  
