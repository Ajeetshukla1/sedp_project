| Practical Title |   | Deliverable |
| --- | --- | --- |
| 11 | Unit & Integration Testing | Test Case Document |
| 12 | Functional & Performance Testing | Testing Report |
| 13 | Agile Workflow & Project Management Agile Sprint Board |   |

Student Management System – Login Module as a common example

## Practical 11: Unit & Integration Testing

Aim: To perform unit testing, integration testing and basic white box testing on the selected project module.

## A. What students need to do

- 1. Select one module from the existing project.

- 2. Identify at least three functions or methods from the source code.

- 3. Perform unit testing on individual functions.

- 4. Perform integration testing between two connected functions or modules.

- 5. Examine the conditions and branches in the source code for white box testing.

- 6. Compare expected and actual outputs and record the results.

## B. Practical file format

- 1. Project name: Student Management System

- 2. Module name: Login Module

- 3. Module description: This module authenticates users based on their username and password.

- 4. Source code: Attach the relevant existing module code.


## 5. Unit testing

Test individual functions independently.

|   | Test ID Function | Input |   | Expected output Actual output Status |   |
| --- | --- | --- | --- | --- | --- |
|   | UT01 validateUsername() admin |   | Valid | Valid | Pass |
|   | UT02 validateUsername() Empty |   | Invalid | Invalid | Pass |
|   | UT03 validatePassword() abc |   | Invalid | Invalid | Pass |
|   | UT04 validatePassword() Admin@123 |   | Valid | Valid | Pass |
|   | UT05 checkCredentials() Incorrect credentials False |   |   | False | Pass |

## 6. Integration testing

Test whether connected functions or components work together correctly.

|   | Test ID | Components tested | Test scenario | Expected output | Actual output | Status |
| --- | --- | --- | --- | --- | --- | --- |
|   |   | IT01 Login + Database Valid credentials |   | Authentication successful | Successful | Pass |
|   |   | IT02 Login + Database | Incorrect credentials | Access denied | Access denied Pass |   |
|   |   |   | IT03 Login + Dashboard Successful login Dashboard opens |   | Dashboard opens | Pass |

## 7. White box testing

Select a small conditional statement from the existing module code.

if username == "" or password == "": return "Invalid Input"elif checkCredentials(username, password): return "Login Successful"else: return "Access Denied"

Students need to test all three branches.

|   | Test ID Branch tested Input condition |   | Expected output |
| --- | --- | --- | --- |
| WB01 If |   | Empty username | Invalid Input |


| WB02 Else-if |   | Correct credentials Login Successful |   |
| --- | --- | --- | --- |
| WB03 Else |   | Incorrect credentials Access Denied |   |

Students should record the actual output and Pass/Fail status for each branch.

- 8. Screenshots: Attach screenshots of test execution.

- 9. Result: Unit testing, integration testing and white box testing were performed on the selected module, and the results were documented.

Suggested minimum work: 5 unit test cases, 3 integration test cases and 3 white box test cases.

## Practical 12: Functional & Performance Testing

Aim: To perform functional testing, black box testing, load testing, stress testing and regression testing on the existing project module.

## A. What students need to do

- 1. Run the existing project module.

- 2. Test the module using valid and invalid inputs without considering the internal source code.

- 3. Apply Equivalence Partitioning and Boundary Value Analysis wherever applicable.

- 4. Check the performance of the module under different workloads.

- 5. Perform stress testing by increasing the workload beyond its expected capacity.

- 6. Perform regression testing after making a minor modification or correcting a bug.

- 7. Prepare a testing report.

## B. Practical file format

- 1. Project name: Student Management System

- 2. Module name: Login Module

- 3. Module description: Brief description of the functionality being tested.

- 4. Functional testing (Black Box Testing)


Students need to check whether the module works according to the specified requirements.

|   |   | Test ID Test scenario | Input | Expected output Actual output |   | Status |
| --- | --- | --- | --- | --- | --- | --- |
|   |   | FT01 Valid login |   | Correct credentials Dashboard opens Dashboard opens Pass |   |   |
|   |   |   | FT02 Invalid password Wrong password Error message |   | Error message | Pass |
|   |   | FT03 Empty username Blank |   |   | Validation message Validation message Pass |   |
|   |   | FT04 Empty password Blank |   |   | Validation message Validation message Pass |   |
|   |   | FT05 Logout | Click logout |   | Login page opens Login page opens Pass |   |

## 5. Equivalence Partitioning

Example: Assume that the acceptable password length is 8–16 characters.

| Partition |   | Input length Expected result |
| --- | --- | --- |
| Invalid partition 5 |   | Rejected |
| Valid partition 10 |   | Accepted |
| Invalid partition 20 |   | Rejected |

## 6. Boundary Value Analysis

|   | Test ID Password length Expected output |   |
| --- | --- | --- |
| BVA01 7 |   | Rejected |
| BVA02 8 |   | Accepted |
| BVA03 9 |   | Accepted |
| BVA04 15 |   | Accepted |
| BVA05 16 |   | Accepted |
| BVA06 17 |   | Rejected |

Students should execute these test cases and record actual outputs and Pass/Fail status. The boundaries must be selected according to their own module requirements.


## 7. Load testing

Students can use Apache JMeter for web applications or a simple test script to generate multiple concurrent requests or operations.

Assuming the expected workload is up to 50 concurrent users:

|   |   | Test ID Concurrent users Average response time Successful requests (%) Observation |   |   |
| --- | --- | --- | --- | --- |
| LT01 1 |   | 0.2 sec | 100% | Normal |
| LT02 10 |   | 0.5 sec | 100% | Normal |
| LT03 25 |   | 0.8 sec | 100% | Normal |
| LT04 50 |   | 1.5 sec | 100% | Slightly slow |

## 8. Stress testing

Increase the workload beyond the expected capacity and observe the behaviour.

|   |   | Test ID Concurrent users Average response time Observation |   |
| --- | --- | --- | --- |
| ST01 75 |   | 2 sec | Working |
| ST02 100 |   | 5 sec | Slow response |
| ST03 200 |   | 10 sec | Some requests failed |

The above performance values are illustrative. Students must record their actual measured values and perform testing only on their own local or authorized test environment.

## 9. Regression testing

Students need to make one small change in their module and check whether existing functionality is still working.

Example modification: Added password length validation.

|   |   | Test ID Existing functionality Before modification After modification Status |   |   |
| --- | --- | --- | --- | --- |
|   | RT01 Valid login | Working | Working | Pass |
|   | RT02 Invalid login | Working | Working | Pass |


RT03 Logout

Working

Working

Pass

10. Screenshots: Attach screenshots of testing and execution results.

- 11. Result: Functional and performance testing were performed, and the behaviour of the module under different testing conditions was analyzed.

## Suggested minimum work:

| Testing technique | Minimum test cases |
| --- | --- |
| Functional testing | 5 |
| Equivalence Partitioning 3 |   |
| Boundary Value Analysis 6 |   |
| Load testing | 3 |
| Stress testing | 3 |
| Regression testing | 3 |

## Practical 13: Agile Workflow & Project Management

Aim: To demonstrate Agile project management using product backlog, sprint planning and Scrum Board for the existing software project.

Tools: Trello or GitHub Projects or MS Word

## A. What students need to do

- 1. Identify the features of their existing project.

- 2. Convert the features into user stories.

- 3. Create a product backlog.

- 4. Divide the work into two sprints.

- 5. Assign tasks to team members.

- 6. Create a Scrum Board using Trello or GitHub Projects or MS Word

- 7. Update task status and demonstrate the board.


Students can use pending enhancements, bug fixing, testing and documentation activities of their existing project to demonstrate Agile workflow.

## B. Practical file format

1. Project name: Student Management System

## 2. Team details

| Team member Role |   | Responsibility |
| --- | --- | --- |
| Student 1 |   | Product Owner Requirements and prioritization |
| Student 2 |   | Scrum Master Sprint coordination |
| Student 3 |   | Developer Module development |
| Student 4 | Developer | Testing and documentation |

## 3. Product backlog

|   | Backlog ID User story |   | Priority Story points |
| --- | --- | --- | --- |
| PB01 | As a student, I want to log in to access my account. High |   | 3 |
| PB02 | As a student, I want to view my profile. | High | 3 |
| PB03 | As a student, I want to reset my password. | Medium 5 |   |
| PB04 | As an admin, I want to manage student records. High |   | 5 |
| PB05 | As a student, I want to log out securely. | Medium 2 |   |

## 4. Sprint planning

|   |   | Sprint Duration Sprint goal |   | Selected backlog items |
| --- | --- | --- | --- | --- |
|   |   |   | Sprint 1 1 week User authentication | PB01, PB05 |
|   |   |   | Sprint 2 1 week Profile and account management PB02, PB03, PB04 |   |


## 5. Sprint backlog

|   | Task ID Task description | Assigned to Status |   |
| --- | --- | --- | --- |
| T01 | Review login code | Student 1 Done |   |
| T02 | Perform login testing | Student 2 Done |   |
| T03 | Fix validation errors | Student 3 In Progress |   |
| T04 | Perform regression testing Student 4 To Do |   |   |
|   | T05 Update documentation | Student 1 To Do |   |

## 6. Scrum Board

Students need to create a board similar to the following:

## 7. Sprint review

| Parameter | Observation |
| --- | --- |
| Total tasks | 5 |
| Completed tasks | 2 |
| In-progress tasks | 1 |
| Pending tasks | 2 |
| Challenges identified Input validation errors |   |


Further improvements Bug fixing and additional testing

8. Screenshots: Attach screenshots

9. Result: Agile project management was demonstrated using product backlog, sprint planning, task allocation and Scrum Board.

Suggested minimum work: 5 user stories, 2 sprint plans and 1 Scrum Board.
