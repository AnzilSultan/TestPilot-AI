# TestPilot AI

**An Intelligent Software Testing and Test Reliability Analysis Platform**

Semester project by **Team 5** (CHRIST University).
Domain: Artificial Intelligence, Software Engineering, Software Testing, Quality Assurance and DevOps.

TestPilot AI helps a team go from requirements to reliable tests: it analyses requirements, generates test cases, executes automated tests, diagnoses failures and reports on test reliability.

---

## Project objectives

1. Turn software requirements into structured test cases.
2. Execute automated tests and record genuine results.
3. Explain *why* tests fail, using evidence from the test output.
4. Measure test reliability and detect flaky tests across runs.
5. Manage the work with Jira, Git and GitHub.

## Project modules

| Module | Name | Frontend screen |
|---|---|---|
| 1 & 2 | Requirement Intelligence and AI Test Case Generation | Req Intelligence, Test Cases |
| **3** | **Automated Test Execution** | **Test Execution** |
| **4** | **Intelligent Failure Diagnosis** | **Failure Diagnosis** |
| 5 & 6 | Flaky Test Detection and Reliability Analytics | Reliability Analytics, Dashboard |

This README documents Modules 3 and 4 in detail. They have a working backend in this repository. The other modules' screens are in the frontend; their backend endpoints are not part of this repository yet, so those screens show default values.

### Module 3: Automated Test Execution

Runs real automated tests and records the results.

- Lists the tests pytest can find, so the user can **select individual tests or run the whole suite**.
- Runs **pytest as a separate process** and reads its JUnit XML report. No result is hard-coded.
- Records per test: test id, status (**PASSED / FAILED / ERROR / SKIPPED**), duration, timestamp, error message, traceback, captured output and category.
- Summarises each run (total, passed, failed, errors, skipped, duration) and keeps the **execution history** in SQLite (run ids `EXE-0001`, `EXE-0002`, …).
- Rejects unknown test ids before running anything, so user input is never passed to pytest as options. Runs that exceed the time limit (120 s) are stopped.
- **Demo mode** gives predictable results for presentations, in the same format.

### Module 4: Intelligent Failure Diagnosis

Analyses every FAILED or ERROR result from Module 3 automatically.

- A **transparent rule-based engine**, with no machine-learning model and no paid API. Every conclusion can be traced to a rule and the evidence it matched.
- Categories: `ASSERTION_FAILURE`, `UNHANDLED_EXCEPTION`, `TIMEOUT`, `MISSING_DEPENDENCY`, `ENVIRONMENT_ERROR` (missing environment variable, missing file, unreachable service), `TEST_SETUP_ERROR` and `UNCLASSIFIED`.
- Each diagnosis keeps three things apart:
  - **Observed evidence**: facts taken from the actual traceback (exception, location, failing line, pytest detail).
  - **Possible causes**: explanations worded as possibilities, never as confirmed root causes.
  - **Debugging steps**: concrete actions to take next.
- Records the **matched rule** and a **confidence level for the classification** (HIGH / MEDIUM / LOW). Output that matches no rule is reported as `UNCLASSIFIED` instead of guessed.
- Diagnoses are stored and can be listed per project or per run.

### How Modules 3 and 4 work together

```
User clicks "Trigger New Execution Run"
        │
        ▼
POST /api/executions/run ──► Module 3: run pytest ──► parse JUnit XML ──► save run + results (SQLite)
                                                                              │
                                                    every FAILED / ERROR result
                                                                              ▼
                                       Module 4: extract evidence ──► apply rules ──► save diagnosis
                                                                              │
                                                                              ▼
                              Execution view shows results · Failure Diagnosis view shows diagnoses
```

## Features implemented (Modules 3 and 4)

- Real pytest execution of a full suite or selected tests
- Per-test results with status, duration, timestamp, error, traceback and output
- Persistent execution history and run summaries
- Rule-based failure classification for 7 categories
- Diagnoses with observed evidence, possible causes, debugging steps, matched rule and confidence
- Automatic diagnosis after every run
- REST API used by the React frontend
- Frontend: test selection, ERROR/SKIPPED statuses, evidence and possible causes on the diagnosis screen
- 31 automated tests for the backend

## Technologies used

| Area | Technology |
|---|---|
| Frontend | React 19, Vite 8, Tailwind CSS 4, lucide-react |
| Backend | Python 3.10+, FastAPI, Uvicorn |
| Test execution | pytest (JUnit XML reports) |
| Storage | SQLite (Python standard library) |
| Backend tests | pytest, FastAPI TestClient (httpx) |
| Project management | Jira (Scrum) |
| Version control and collaboration | Git, GitHub |

## Folder structure

```
TestPilot-AI/
├── backend/                      # Modules 3 & 4 (Python)
│   ├── app/
│   │   ├── main.py               # FastAPI endpoints; runs tests then diagnoses failures
│   │   ├── storage.py            # SQLite: runs, results, diagnoses
│   │   ├── execution/            # Module 3
│   │   │   ├── runner.py         # runs pytest, collects results
│   │   │   ├── junit_parser.py   # JUnit XML -> result records
│   │   │   └── demo.py           # demo mode
│   │   └── diagnosis/            # Module 4
│   │       └── engine.py         # rule-based diagnosis engine
│   ├── sample_app/               # sample application + test suite that Module 3 runs
│   │   ├── registration.py       # registration service with deliberately seeded defects
│   │   └── test_registration.py  # 11 tests (passing and intentionally failing)
│   ├── tests/                    # tests for Modules 3 & 4
│   ├── requirements.txt
│   └── pytest.ini
├── src/                          # React frontend (all modules)
│   ├── views/ExecutionView.jsx           # Module 3 screen
│   ├── views/FailureDiagnosisView.jsx    # Module 4 screen
│   └── api.js
├── package.json
└── vite.config.js                # forwards /api to http://127.0.0.1:8000
```

## Installation

Requirements: **Git**, **Python 3.10 or newer**, **Node.js (LTS)**.

```bat
git clone https://github.com/AnzilSultan/TestPilot-AI.git
cd TestPilot-AI

cd backend
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
cd ..

npm install
```

On macOS or Linux, use `.venv/bin/python` instead of `.venv\Scripts\python`.

## Running the application

Open two terminals.

**Terminal 1: backend (Modules 3 & 4)**
```bat
cd backend
.venv\Scripts\python -m uvicorn app.main:app --port 8000
```

**Terminal 2: frontend**
```bat
npm run dev
```

Open http://localhost:3000. Go to **Test Execution**, choose **Real Pytest Subprocess Runner**, optionally tick tests, then click **Trigger New Execution Run**. Open **Failure Diagnosis** to see the diagnoses.

The API documentation is at http://127.0.0.1:8000/docs.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/executions/tests` | Tests available for selection |
| POST | `/api/executions/run` | Run tests (`mode`: `pytest` or `demonstration`, optional `test_ids`) and diagnose failures |
| GET | `/api/executions` | Execution history |
| GET | `/api/executions/{id}` | One run with its results and diagnoses |
| GET | `/api/failures` | Stored diagnoses |
| GET | `/api/failures/{id}` | One diagnosis |

## Running the automated tests

```bat
cd backend
.venv\Scripts\python -m pytest
```

Expected result: **31 passed** (one `StarletteDeprecationWarning` comes from the FastAPI test-client library, not from project code).

The sample suite that Module 3 executes contains intentional failures and is **not** part of the command above. To run it directly:

```bat
cd backend\sample_app
..\.venv\Scripts\python -m pytest
```

## Example execution results

Sample suite run on a clean install (`xlsxwriter` not installed):

| Status | Test | Category |
|---|---|---|
| PASSED | test_valid_email_is_accepted | functional |
| PASSED | test_invalid_email_is_rejected | negative |
| PASSED | test_new_user_can_register | functional |
| PASSED | test_duplicate_username_is_rejected | negative |
| PASSED | test_weak_password_is_rejected | negative |
| FAILED | test_password_of_exactly_minimum_length_is_accepted | boundary |
| FAILED | test_profile_lookup_is_case_insensitive | functional |
| FAILED | test_verification_email_is_sent_within_time_limit | integration |
| FAILED | test_smtp_host_is_configured | environment |
| FAILED | test_users_can_be_exported_to_excel | integration |
| ERROR | test_seeded_users_can_log_in | functional |

Summary: 11 tests: 5 passed, 6 unsuccessful (5 failed, 1 error).

The failures are deliberate. The sample application has seeded defects (an off-by-one password rule and a case-sensitive lookup), a slow mail call, a missing environment variable, an optional package and a missing data file. They give Module 4 genuine failures to diagnose. Setting `TESTPILOT_SMTP_HOST` or installing `xlsxwriter` makes those tests pass.

## Example failure diagnosis

Output for `test_password_of_exactly_minimum_length_is_accepted`:

- **Category:** `ASSERTION_FAILURE` · **Confidence:** HIGH · **Rule:** `assertion-error`
- **Expected:** The condition `validate_password("Secure12") == []` should be true.
- **Actual:** The assertion failed at test_registration.py:67. pytest reported: `AssertionError: assert ['must be at ...8 characters'] == []`. Left contains one more item: 'must be at least 8 characters'.
- **Observed evidence**
  - Status: FAILED (during test call)
  - Exception: AssertionError: assert ['must be at ...8 characters'] == []
  - Failing line in project code: `assert validate_password("Secure12") == []`
  - pytest detail: Left contains one more item: 'must be at least 8 characters'
- **Possible causes (not confirmed)**
  - The code under test may return a different value from the one the test expects (a possible defect).
  - The expected value in the test may be out of date if the requirement changed.
  - The test data or setup may not match what the assertion assumes.
- **Debugging steps**
  1. Open test_registration.py:67 and read the assertion and the values pytest printed.
  2. Call the function under test with the same input in a Python shell and inspect the result.
  3. Check the requirement to decide whether the code or the test is wrong.
  4. Re-run only this test with full detail: `pytest "test_registration.py::test_password_of_exactly_minimum_length_is_accepted" -vv`

Other failures in the same run are classified as `UNHANDLED_EXCEPTION` (TypeError from a `None` lookup result), `TIMEOUT`, `ENVIRONMENT_ERROR` (missing `TESTPILOT_SMTP_HOST`; missing `seed_users.json` during setup) and `MISSING_DEPENDENCY` (`xlsxwriter`).

## Team

| Name | Register no. | Role in the project |
|---|---|---|
| Alisha Sajeev | 2341601 | Team member |
| Anzil Sultan | 2341608 | Modules 3 & 4: Automated Test Execution and Intelligent Failure Diagnosis |
| Austin C Sajan | 2341613 | Team member |

### Individual contribution: Anzil Sultan (Modules 3 & 4)

- Planned the work in Jira: epic SCRUM-5, tasks SCRUM-6 to SCRUM-12, Sprint 1.
- Built the backend for Modules 3 and 4 (`backend/`): pytest runner, JUnit parser, result storage and history, rule-based diagnosis engine and REST API.
- Wrote the sample application and test suite, and 31 automated backend tests.
- Validated the merged code on Windows and fixed two defects found there (SCRUM-12, PR #4).
- Updated the Module 3 and 4 frontend screens and the API client (`src/views/ExecutionView.jsx`, `src/views/FailureDiagnosisView.jsx`, `src/components/ExecutionDetailModal.jsx`, `src/api.js`, `src/App.jsx`).
- Managed the branches, commits and Pull Requests listed below.

Contributions to the other modules are made by the other team members and are not described in this document.

## Project management and version control

- **Jira board:** https://testpilotai2341608.atlassian.net/jira/software/projects/SCRUM/boards/1
- **GitHub repository:** https://github.com/AnzilSultan/TestPilot-AI

### Jira

| Key | Item | Type |
|---|---|---|
| SCRUM-5 | Automated Test Execution and Intelligent Failure Diagnosis | Epic |
| SCRUM-6 | Analyse and design the automated test execution workflow | Task |
| SCRUM-7 | Implement pytest-based automated test execution | Task |
| SCRUM-8 | Record and manage test execution results and history | Task |
| SCRUM-9 | Implement evidence-based failure classification | Task |
| SCRUM-10 | Generate failure diagnoses with possible causes and debugging steps | Task |
| SCRUM-11 | Integrate test execution with failure diagnosis (API and UI) | Task |
| SCRUM-12 | Test and validate Modules 3 and 4 | Task |

Sprint: **Sprint 1: Automated Test Execution and Failure Diagnosis** (29 Nov – 13 Dec 2026).

### Branching strategy

- `main` always holds reviewed, working code. Nobody commits to it directly.
- Each piece of work gets a feature branch named after its Jira issue: `feature/SCRUM-<id>-<short-description>`.
- Every commit message starts with its Jira key(s), e.g. `SCRUM-7 …`.
- A branch reaches `main` only through a Pull Request that is reviewed and tested first.

| Branch | Jira issues | Merged by |
|---|---|---|
| `feature/SCRUM-7-automated-test-execution` | SCRUM-7, SCRUM-8 | PR #1 |
| `feature/SCRUM-9-failure-diagnosis` | SCRUM-9, SCRUM-10, SCRUM-11 | PR #2 |
| `docs/SCRUM-12-readme` | SCRUM-12 | PR #3 |
| `fix/SCRUM-12-windows-output` | SCRUM-12 | PR #4 |

### Commit history (Modules 3 & 4, up to PR #2)

Later commits (README, validation fixes) are listed on GitHub: https://github.com/AnzilSultan/TestPilot-AI/commits/main

```
88ba4b4  Merge pull request #2 from AnzilSultan/feature/SCRUM-9-failure-diagnosis
05b0502  SCRUM-11 Integrate test execution with failure diagnosis (API and UI)
589b0d2  SCRUM-9 SCRUM-10 Add rule-based failure classification and diagnosis engine
312e90b  Merge feature/SCRUM-7-automated-test-execution into feature/SCRUM-9-failure-diagnosis
b3c18c8  Merge pull request #1 from AnzilSultan/feature/SCRUM-7-automated-test-execution
908b65e  SCRUM-8 Add SQLite storage for execution results and history
8265427  SCRUM-7 Implement pytest-based automated test execution
f2ee540  first commit
```

### Pull Request workflow

1. Create a feature branch from `main` and commit with Jira keys.
2. Run the tests locally, then push the branch to GitHub.
3. Open a Pull Request into `main`, describing the objective, Jira issues, changes, tests and limitations.
4. Review the changed files and the test results; record the review in the PR conversation.
5. Merge with a merge commit once approved, then update the Jira issues to Done.

| PR | Title | Jira |
|---|---|---|
| [#1](https://github.com/AnzilSultan/TestPilot-AI/pull/1) | Automated test execution with result history (Module 3) | SCRUM-7, SCRUM-8 |
| [#2](https://github.com/AnzilSultan/TestPilot-AI/pull/2) | Intelligent failure diagnosis and Module 3–4 integration | SCRUM-9, SCRUM-10, SCRUM-11 |
| [#3](https://github.com/AnzilSultan/TestPilot-AI/pull/3) | README for Modules 3 and 4 and DevOps workflow | SCRUM-12 |
| [#4](https://github.com/AnzilSultan/TestPilot-AI/pull/4) | Fix empty output sections and Windows paths found during validation | SCRUM-12 |

## Known limitations

- The diagnosis engine is rule-based. It recognises the listed categories; anything else is reported as `UNCLASSIFIED`.
- A test run happens inside the HTTP request, so the request waits for the suite to finish (limit 120 s). Large suites would need a background job queue.
- Module 3 runs the bundled sample suite (`backend/sample_app`). Running another project's tests needs a configurable suite path.
- Some sample-suite results depend on the machine: the Excel export test passes if `xlsxwriter` is installed, and the SMTP test passes if `TESTPILOT_SMTP_HOST` is set.
- The backend for Modules 1, 2, 5 and 6 is not in this repository; those screens show default values.
- The FastAPI test client prints a deprecation warning from the Starlette library during the backend tests.
