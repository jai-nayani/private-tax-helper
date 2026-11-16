# IRS UAT scenario index

Generated from `SPIKE/vendor/irs-twe/tests/twe-uat-split-withholdings-2026-04-30.csv`.
Row 1 of the sheet is a source marker, row 2 is the key scenario feature, the row labelled `Scenario:` holds the scenario name used by the IRS test code.

Scenario columns: 86. Rows: 360.

| Column | Scenario name | General topic | Key feature |
|---:|---|---|---|
| 2 | 1.Parameters | 2026 parameters | Single, OB3, itemized |
| 3 | 2.Parameters | 2026 parameters | Single, OB3, itemized, no SSN |
| 4 | 3. Parameters | Child Tax Credit, OB3 – No Tax on Car Loan Interest, Standard Deduction | Married filing jointly, salary, 1 child, multiple incomes, car loan interest |
| 5 | 4. Parameters | Wages, Filing Status | Single filer, new job |
| 6 | 5. Parameters | Wages, EITC, Child Tax Credit, ODC, Filing Status Single | Single, low wages, 2 dependents |
| 7 | 6. Parameters | Filing Status HOH, Wages, Child Tax Credit, ODC, EITC | Head of Household, wages only |
| 8 | 7. Parameters | Social Security, Wages, Senior Deduction, Standard Deduction | Single, Social Security + part-time wages, senior deduction |
| 9 | 8. Parameters | Self-Employment Income, Traditional IRA Deduction, QBI Deduction, Adjustments | Single, self-employed income, IRA contributions |
| 10 | 9. Parameters | Wages, Interest Income, Dividends, Student Loan Interest Adjustment | Single, wages + dividends + interest + student loan interest |
| 11 | 10. Parameters | Wages, EITC, Standard Deduction | Single, low wages, no dependents, EITC eligible |
| 12 | 11. Parameters | Wages, OB3 – No Tax on Overtime, Withholding | Single, wages + overtime income |
| 13 | 12. Parameters | Wages, OB3 – No Tax on Tips, Withholding | Single, wages + tip income |
| 14 | 13. Parameters | Wages, Capital Gains, Investment Income | Single, wages + short term gains + investment income |
| 15 | 14. Parameters | Rental Income, Schedule E | Single, wages + rental income |
| 16 | 15. Parameters | AMT Credit, Wages, Investment Income | Single, high wages +Cap Gains + Investment |
| 17 | 15b. Parameters | AMT Credit, Wages, Investment Income | Single, high wages +Cap Gains + Investment, overall limitation |
| 18 | 16. Parameters | Itemized Deductions, SALT Cap, Mortgage Interest, Charitable Contributions, Medical Expenses | MFJ, high itemized deductions (mortgage interest, SALT, charity, medical) |
| 19 | 17. Parameters | Wages, OB3 – No Tax on Tips, OB3 – No Tax on Overtime, OB3 – No Tax on Car Loan Interest | Single, wages + tips + overtime + car loan interest |
| 20 | 18. Parameters | HSA Deduction, IRA Deduction, Educator Expenses, Wages, Adjustments | Single, wages + HSA + IRA + educator expenses |
| 21 | 19. Parameters | American Opportunity Credit, Dependent Rules, Filing Status MFJ | MFJ, college student dependent + tuition payments |
| 22 | 20. Parameters | Foreign Tax Credit, Investment Income, Wages | Single, wages + foreign investment income |
| 23 | 21. Parameters | General Business Credit, Self-Employment, QBI Interaction | Self-employed filer with business credit-eligible expenses |
| 24 | 22. Parameters | No tax on overtime, No tax on tips | MFS, No tax on tips, No tax on overtime, SALT, phased out |
| 26 | 1 | 2026 | MFJ, High Income, 1 child, Multi, Car loan |
| 27 | 2 | 2026 | Single, SS, part time, senior deduction |
| 28 | 3 | 2026 | Single, low wages, EITC, no dependents |
| 29 | 4 | 2026 | SE, Wages, QBI |
| 30 | 5 | 2026 | MFJ, high itemized deductions (mortgage, SALT, charity, medical) |
| 32 | 1.WHC-2282 | Additional Elder Deduction | Single, salary, full deduction |
| 33 | 2.WHC-2282 | Additional Elder Deduction | Single, salary, partial deduction, standard |
| 34 | 3.WHC-2282 | Additional Elder Deduction | Single, pension, SS, partial deduction, standard |
| 35 | 5.WHC-2282 | Additional Elder Deduction | Single, salary, full deduction, itemized |
| 36 | 8.WHC-2282 | Additional Elder Deduction | MFJ, salary, full deduction, standard |
| 37 | 14.WHC-2282 | Additional Elder Deduction | MFJ,  salary, pension, zero deduction, itemized |
| 38 | 24.WHC-2282 | Additional Elder Deduction | MFJ,  salary, pension, phased out deduction, one SSN |
| 39 | 17.WHC-2282 | Additional Elder Deduction | HH, pension, partial deduction, standard |
| 40 | 25.WHC-2282 | Additional Elder Deduction | MFS, wage, partial deduction, itemized |
| 42 | 2.WHC-2285 | No tax on tips | Single, full tip deduction |
| 43 | 3.WHC-2285 | No tax on tips | Single, partial deduction |
| 44 | 8.WHC-2285 | No tax on tips | Single, two tipped jobs |
| 45 | 10.WHC-2285 | No tax on tips | MFJ, two tipped jobs, no SSN user |
| 46 | 15.WHC-2285 | No tax on tips | MFJ, three tipped jobs, max |
| 47 | 16.WHC-2285 | No tax on tips | HH, two tipped jobs, itemized |
| 49 | 2.WHC-2288 | No tax on overtime | Single, 1 job, factor 2, partial deduction |
| 50 | 3.WHC-2288 | No tax on overtime | Single, 1 job, factor 1.5, partial deduction |
| 51 | 6.WHC-2288 | No tax on overtime | Single, 2 jobs,  partial deduction |
| 52 | 9.WHC-2288 | No tax on overtime | MFj, 2 jobs, maximum deduction |
| 53 | 11.WHC-2288 | No tax on overtime | MFj, 2 jobs, phased out deduction, no SSN spouse |
| 54 | 13.WHC-2288 | No tax on overtime | HH, 1 job, tips and OT |
| 55 | 14.WHC-2288 | No tax on overtime | MFS, 1 job, tips and OT |
| 57 | 3.WHC-2291 | No tax on car loan interest | Single, phasedout deduction |
| 58 | 4.WHC-2291 | No tax on car loan interest | Single, zero deduction |
| 59 | 6.WHC-2291 | No tax on car loan interest | MFS, phased out, no SSN, CTC |
| 60 | 7.WHC-2291 | No tax on car loan interest | MFJ, max amount deduction |
| 61 | 10.WHC-2291 | No tax on car loan interest | HH,  phased out deduction, CTC, QBI |
| 63 | 2. WHC-2311 | CTC - 70104 | Single, one child, non-refundable |
| 64 | 3. WHC-2311 | CTC - 70104 | Single, one child, refundable partial |
| 65 | 7. WHC-2311 | CTC - 70104 | MFJ, 3 children, one SSN, full refundable |
| 66 | 9. WHC-2311 | CTC - 70104 | HH,1 child, non-refundable |
| 67 | 10. WHC-2311 | CTC - 70104 | MFS, 2 child, no SSN |
| 69 | 2 | QBI | Single, Full QBI, under threshold |
| 70 | 3 | QBI | Single, small QBI, under threshold |
| 71 | 4 | QBI | Single, 1k QBI, under threshold |
| 72 | 5 | QBI | Single, 10k QBI, over low threshold |
| 73 | 6 | QBI | Single, QBI, over high threshold |
| 74 | 8 | QBI | MFJ, QBI full, under threshold |
| 75 | 11 | QBI | HH, partial QBI, over low threshold |
| 76 | 12 | QBI | MFS, partial QBI, over high threshold |
| 78 | 2. WHC-2297 | SALT | Single, SALT under 10k |
| 79 | 3. WHC-2297 | SALT | HH, SALT, phased out under 40k |
| 80 | 4. WHC-2297 | SALT | QW, SALT, max amount |
| 81 | 6. WHC-2297 | SALT | MFJ, no phase out |
| 82 | 7. WHC-2297 | SALT | MFj, SALT, phased out down to 10k |
| 83 | 8. WHC-2297 | SALT | MFS, SALT, phased out |
| 84 | 9. WHC-2297 | SALT | MFS, SALT, phased out to min |
| 88 | 1 | No tax on overtime | Single, No tax on overtime, factor 2, itemized,SSN |
| 89 | 2 | No tax on overtime | HH, 2 jobs |
| 90 | 3 | Mortgage Insurance Premium | Single, MIP phased out |
| 91 | 4 | Mortgage Insurance Premium | MFS, MIP phased out |
| 92 | 5 | Adoption Credit | MFJ, adoption 1 child full |
| 93 | 6 | Adoption Credit | MFJ, adoption 2 children phasedout |
| 94 | 7 | Overall limitation on itemized deduction | MFJ, high income, itemized, charity, adoption |
| 95 | 8 | Withholding shutdown | QW, overwithheld |
| 96 | 9 | Split withholding | MFJ, multiple incomes |
| 97 | 10 | Split withholding | MFJ, multiple incomes, biggest jobs stops |
| 98 | 11 | Split withholding | MFJ, multiple jobs, 2 jobs stop |

## Row labels (inputs first, expected results at the end)

2. Key scenario feature:
3. General Topic:
4. Scenario:
5. DateRun
6. About You
7. F-Status (1=S; 2=MJ; 3=MS; 4=HH; 5=QW)
8. Job or pension?
9. 65 or Older (1=yes)
10. Spouse 65 or Older (1=yes)
11. Blind (1=yes)
12. Spouse Blind (1=yes)
13. Valid SSN (self)
14. Valid SSN (spouse)
15. Claimed as a Dependent
16. Plan to claim dependents?
17. Number of jobs
18. Income
19. Previous job income-User
20. Withholding from previous job-User
21. 401KYTD0-User
22. HSAYTD0-User
23. Tip Income on previous job self
24. Overtime income on previous job self
25. Overtime factor on previous job self
26. Previous job income-Spouse
27. Withholding from previous job-Spouse
28. 401KYTD0-Spouse
29. HSAYTD0-Spouse
30. Tip income on previous job - spouse
31. Overtime income on previous job - spouse
32. Overtime factor on previous job -spouse
33. "Job" 1
34. Pension? (1=yes)
35. What best describes when you earn?
36. Job start1
37. Job end1
38. payFrequency1 (1=W; 2=BW; 3=SM; 4=M)
39. recentPPd End1
40. recentPayDate1
41. paymentPerPPd1
42. paymentYTD1
43. Is this correct?
44. annualPayment1
45. taxWhPerPPd1
46. taxWhYTD1
47. Present
48. Past
49. Start Date
50. End Date
51. Enter wages or salary year-to-date
52. Enter taxes paid year-to-date
53. Future
54. Start Date
55. End Date
56. Select any that apply 1
57. 401k
58. 401kPerPPd1
59. 401kYTD1
60. HSAPerPPd1
61. HSAYTD1
62. FutureBonusAmount1
63. PastBonusAmount1
64. Annual Tip Income from Job 1
65. Annual Overtime Income from Job1
66. Overtime factor Job 1
67. "Job" 2
68. Pension? (1=yes)
69. What best describes when you earn?
70. Job start2
71. Job end2
72. payFrequency2 (1=W; 2=BW; 3=SM; 4=M)
73. recentPPd End2
74. recentPayDate2
75. paymentPerPPd2
76. paymentYTD2
77. Is this correct?
78. annualPayment2
79. taxWhPerPPd2
80. taxWhYTD2
81. Present
82. Past
83. Start Date
84. End Date
85. Enter wages or salary year-to-date
86. Enter taxes paid year-to-date
87. Future
88. Start Date
89. End Date
90. Select any that apply 2
91. 401k
92. 401kPerPPd2
93. 401kYTD2
94. HSAPerPPd2
95. HSAYTD2
96. FutureBonusAmount2
97. PastBonusAmount2
98. Annual Tip Income from Job 2
99. Annual Overtime Income from Job 2
100. Overtime factor Job 2
101. "Job" 3 (Spouse)
102. Pension? (1=yes)
103. What best describes when you earn?
104. Job start3
105. Job end3
106. payFrequency3 (1=W; 2=BW; 3=SM; 4=M)
107. recentPPd End3
108. recentPayDate3
109. paymentPerPPd3
110. paymentYTD3
111. Is this correct?
112. annualPayment3
113. taxWhPerPPd3
114. taxWhYTD3
115. Present
116. Past
117. Start Date
118. End Date
119. Enter wages or salary year-to-date
120. Enter taxes paid year-to-date
121. Future
122. Start Date
123. End Date
124. Select any that apply 3
125. 401k
126. 401kPerPPd3
127. 401kYTD3
128. HSAPerPPd3
129. HSAYTD3
130. FutureBonusAmount3
131. PastBonusAmount3
132. Annual Tip Income from Job 3
133. Annual Overtime Income from Job 3
134. Overtime factor Job 3
135. "Job" 4 (Spouse)
136. Pension? (1=yes)
137. What best describes when you earn?
138. Job start4
139. Job end4
140. payFrequency4 (1=W; 2=BW; 3=SM; 4=M)
141. recentPPd End4
142. recentPayDate4
143. paymentPerPPd4
144. paymentYTD4
145. Is this correct?
146. annualPayment4
147. taxWhPerPPd4
148. taxWhYTD4
149. Present
150. Past
151. Start Date
152. End Date
153. Enter wages or salary year-to-date
154. Enter taxes paid year-to-date
155. Future
156. Start Date
157. End Date
158. Select any that apply 4
159. 401k
160. 401kPerPPd4
161. 401kYTD4
162. HSAPerPPd4
163. HSAYTD4
164. FutureBonusAmount4
165. PastBonusAmount4
166. Annual Tip Income from Job 4
167. Annual Overtime Income from Job 4
168. Overtime factor Job 4
169. Social Security: User
170. Start date
171. End date
172. SS monthly benefit
173. SS benefit YTD
174. SS monthly withholding
175. SS withholding YTD
176. Social Security: Spouse
177. Start date
178. End date
179. SS monthly benefit
180. SS benefit YTD
181. SS monthly withholding
182. SS withholding YTD
183. Other
184. scholarshipAmount
185. scholarshipTaxPaid
186. unemploymentTaxPaid
187. selfEmploymentAmount-User
188. Past estimated payments-User
189. Planned estimated payments-User
190. selfEmploymentAmount-Spouse
191. Past estimated payments-Spouse
192. Planned estimated payments-Spouse
193. InterestOrdinaryDividends
194. QualifiedDividends
195. CapitalGainsDistns
196. ShortTermGains(or losses)
197. OtherLongTermGains(or losses)
198. RentsRoyalties (or losses)
199. SchedEpassive
200. S-CorpNonPassive
201. unemploymentAmount
202. otherTaxableIncome
203. WithholdingOther
204. EstdTaxPymntsToDate
205. Adjustments
206. studentLoanInterest
207. educatorExpense
208. IRAcontribution
209. HSAdeduction
210. movingExpense
211. alimonyPaid
212. penaltyEarlyWithdrawal
213. businessCredits
214. Total Adjustments entered
215. Deductions
216. Interest you Paid
217. Mortgage Insurance Premium
218. SALT you paid
219. MedicalExpenses
220. Gifts to Charity
221. Cash gift to charity
222. Casualty Lossess
223. Other Itemized Deductions
224. Car loan interest
225. Itemize even if smaller (1=yes)
226. Tax Credits
227. User Age
228. Spouse Age
229. Child1Age
230. Child2Age
231. Child3Age
232. Child4Age
233. qualChildrenCDCC
234. ChildCareExpenses
235. How many QC for EITC
236. Adoption Tax Credit
237. QualifiedChildrenAdoptionCredit
238. Foreign Tax Credit
239. Number of students
240. AOTC
241. LLC
242. Retirement Savings Credit
243. Residental Energy Credit
244. Mortgage Interest Credit
245. Elderly or Disabled Credit
246. General Business Credit
247. AMT Credit
248. AltMotorVehicleCredit
249. AltFuelVehicleCredit
250. Plug-inElectricVehicleCredit
251. Results
252. do-nothingTaxWithholding
253. anticipatedTaxB4RefundableCredits
254. Refundable credits
255. do-nothingRefund (Baldue)
256. Slider Position (0, 5, or 15)
257. "Job" 1
258. WhNeedPerPPd1
259. standardWhAmountPerPPd1
260. StandardWHAmountPerPPd1_4ab
261. W4-P Allowances1
262. W-4 Line3Amount1
263. W-4 Line4aAmount1
264. W-4 Line4bAmount1
265. W-4 Line4cAmount1
266. "Job" 2
267. WhNeedPerPPd2
268. standardWhAmount2
269. StandardWHAmountPerPPd2_4ab
270. W4-P Allowances2
271. W-4 Line3Amount2
272. W-4 Line4aAmount2
273. W-4 Line4bAmount2
274. W-4 Line4cAmount2
275. "Job" 3
276. WhNeedPerPPd3
277. standardWhAmount3
279. W4-P Allowances3
280. W-4 Line3Amount3
281. W-4 Line4aAmount3
282. W-4 Line4bAmount3
283. W-4 Line4cAmount3
284. "Job" 4
285. WhNeedPerPPd4
286. standardWhAmount4
288. W4-P Allowances4
289. W-4 Line3Amount4
290. W-4 Line4aAmount4
291. W-4 Line4bAmount4
292. W-4 Line4cAmount4
293. Summary Table
294. Net pre-tax income
295. Expected total prepaid this yr
296. Adjustments
297. studentLoanInterest allowed
298. educatorExpense allowed
299. Total Adjustments
300. AGI
301. Deductions
302. medicalExpenses allowed
303. SALT deduction allowed
304. Additional Elder Deduction (70103)
305. Total standard or itemized deductions
306. QBI deduction
307. No tax on tips deduction
308. No tax on overtime deduction
309. No tax on car loan interest deduction
310. Mortgate insurance premium deduction
311. Tax Before Credits
312. Taxable income
313. Income tax before credits
314. Tax Credits
315. CTC + Credit for Other Dep
316. C&DCC
317. Non-Ref Edn credits
318. Non-Ref Adoption credit
319. Total non-refundable credits
320. Addl CTC
321. EITC
322. Refundable Edn credits
323. Refundable Adoption credit
324. Total refundable credits
325. Final Summary
326. Income tax before refundable credits
327. Additional Medicare Tax:
328. Self-Employment Tax
329. NetInvestmentIncomeTax
330. Refundable credits
331. Total tax after refundable credits
332. RecommTaxPaid
333. Recommended refund excl. ref. credits
334. Other intermediate values
335. Projected refund after credits
336. "Job" 1
337. Partial first paycheck (%)
338. Full paychecks to date
339. Additional paychecks before new W-4
340. Ppaychecks remaining with new W-4
341. Partial last paycheck (%)
342. "Job" 2
343. Partial first paycheck (%)
344. Full paychecks to date
345. Additional paychecks before new W-4
346. Full paychecks remaining with new W-4
347. Partial last paycheck (%)
348. "Job" 3
349. Partial first paycheck (%)
350. Full paychecks to date
351. Additional paychecks before new W-4
352. Full paychecks remaining with new W-4
353. Partial last paycheck (%)
354. "Job" 4
355. Partial first paycheck (%)
356. Full paychecks to date
357. Additional paychecks before new W-4
358. Full paychecks remaining with new W-4
359. Partial last paycheck (%)
360. Notes:
