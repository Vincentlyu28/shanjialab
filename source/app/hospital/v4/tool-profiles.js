export const profiles={
 yinyoujinyou:{
  features:[['分析表格并制作科研图表','Analyze tables and produce research figures'],['检索文献并整理引用','Find literature and organize citations'],['把多张图排成论文或汇报用的多面板图稿','Arrange multiple figures for a paper or presentation']],
  audience:['正在做课题、论文或汇报的医学生、临床医生和科研人员。','Medical students, clinicians and researchers working on a study, manuscript or talk.'],
  example:['先取一份虚构数据表做图，再把图和两张已有素材放进同一画布，看看能否完成汇报所需的排版。','Use a fictional data table to make a figure, then lay it out with two existing images to prepare a slide.'],
  boundary:['写作与润色在原站标为规划中；请以原站功能、价格和账户要求为准。','The original site labels writing assistance as planned. Check it for current features, pricing and account terms.'],
 },
 odontogram:{
  features:[['切换 FDI、Universal 或 Palmer 牙位编号','Switch among FDI, Universal and Palmer charting'],['绘制牙面、充填修复与牙周状态','Record tooth surfaces, restorations and periodontal findings'],['导出 FHIR R4 数据供下游工具读取','Export FHIR R4 data for downstream tools']],
  audience:['需要理解口腔结构化记录的临床、教学和产品团队。','Dental clinicians, educators and software teams exploring structured charting.'],
  example:['用虚构混合牙列记录一颗乳牙，再导出并重新导入，核对编号和标记是否保留。','Chart one primary tooth in a fictional mixed dentition, then re-import the export and check the numbering and marks.'],
 },
 coronary:{
  features:[['在立体心脏中选取不同冠脉段','Select coronary segments on a 3D heart'],['对照模拟心电图与超声运动','Compare simulated ECG and echo motion'],['在随时间变化的病例中反复观察','Review cases whose findings evolve over time']],
  audience:['学习心电图和冠脉解剖关系的医学生及住院医生。','Students and residents learning how coronary anatomy relates to ECG findings.'],
  example:['只在模拟器里切换两个不同冠脉位置，观察哪几组导联和超声视图发生变化。','Switch between two locations in the simulator and compare the affected leads and echo views.'],
 },
 skin:{
  features:[['观察三维皮肤的分层结构','Inspect the layers of a 3D skin model'],['比较不同操作在模型中的组织变化','Compare simulated tissue changes between interventions'],['查看用模型展示的瘢痕形态','Explore model-based scar appearances']],
  audience:['希望通过三维模型理解皮肤组织与瘢痕的学习者。','Learners who want a three-dimensional view of tissue changes and scars.'],
  example:['选同一块虚拟皮肤，用两种不同的操作模式比较示意结果。','Compare two modes on the same virtual patch of skin.'],
 },
 gaze:{
  features:[['切换九个注视方向','Explore the nine directions of gaze'],['用对照观察演示的眼球运动','Compare simulated eye movements side by side'],['在模型中区分不同脑神经受累示例','Explore examples of different cranial nerve palsies']],
  audience:['眼科、视光和神经定位的入门学习者。','Learners in ophthalmology, optometry and neurologic localization.'],
  example:['先观察正常模型，再选择一个模拟受累条件，比较正前方和侧方注视。','Observe the normal model, then choose a simulated palsy and compare forward with lateral gaze.'],
 },
 night:{
  features:[['从模拟值班队列接收多个病例','Receive several simulated cases on a night-shift queue'],['根据新信息重新安排优先级','Reprioritize as new information arrives'],['在动态场景中练习检查和会诊决策','Practice workup and consult choices as cases evolve']],
  audience:['需要练习夜班多病例管理的学生和住院医生。','Students and residents practicing multiple-patient prioritization on call.'],
  example:['记录自己第一次如何安排三个模拟病例的顺序，在回看时标记让你改变判断的信息。','Record how you prioritize three simulated cases and note what new information changes that order.'],
 },
 mental:{
  features:[['通过语音询问 AI 模拟患者','Interview AI-simulated patients by voice'],['选择已有病例或设置练习场景','Choose a case or set up a practice scenario'],['查看问诊后的结构化反馈','Review structured feedback after the interview']],
  audience:['练习精神科病史采集和访谈的学生与住院医生。','Students and residents practicing psychiatric interviews and history-taking.'],
  example:['用预设练习病例体验一次访谈，记录反馈里有哪些遗漏项；不要输入真实病历。','Try a preset case and note the gaps identified in feedback; do not enter patient records.'],
  boundary:['原站在山甲的访问环境中未完成试用，也未独立验证反馈准确性。','Shanjia could not complete a trial from its browsing environment and has not validated the feedback.'],
 },
 pressure:{
  features:[['调整模拟心脏的前负荷、后负荷和收缩力','Adjust simulated preload, afterload and contractility'],['观察压力–容积环移动和形变','Watch the pressure–volume loop move and change shape'],['对照不同循环支持的教学情境','Compare teaching scenarios involving circulatory support']],
  audience:['在学心脏生理和重症基础的学生与临床医生。','Learners and clinicians studying cardiac physiology and critical care basics.'],
  example:['选定一个基础情境，每次只修改一个参数，比较压力–容积环变化。','Start from one baseline and change one parameter at a time to compare loop shapes.'],
 },
 axial:{
  features:[['在正常头颅 CT 上练习识别结构','Practice recognizing structures on normal head CT'],['通过游戏化流程复习解剖定位','Review anatomy through a game-like flow'],['把易混淆的标志加入下一轮复习','Keep track of landmarks to review in another round']],
  audience:['请将它用于正常头颅 CT 解剖学习，不用它判读患者扫描。','Use it to learn normal head CT anatomy, not to interpret patient scans.'],
  example:['在一轮练习后记录自己认错的结构，再回到解剖资料复核。','Record missed landmarks after one round, then cross-check them against an anatomy reference.'],
 },
 pedi:{
  features:[['查看多套儿童及早产儿生长参照','Browse pediatric and preterm growth references'],['计算相应百分位数及 Z 分数','Calculate percentiles and z-scores for a selected reference'],['先核对年龄、人群和生长参照版本','Check age ranges, populations and reference versions']],
  audience:['阅读儿童生长数据的临床和教学人员。','Clinicians and educators reviewing child growth data.'],
  example:['用同一组虚构数据比较两个参照，并注明两者适用人群有什么不同。','Compare two references with the same fictional measurements and record their intended populations.'],
  boundary:['不同参照可能给出不同结果，不把跨地区参照直接当作中国人群标准。','References may yield different outputs; do not assume another region’s charts apply to a Chinese population.'],
 },
 think:{
  features:[['先独立写下鉴别思路','Write your differential before using AI'],['按练习步骤组织论据和不确定性','Organize evidence and uncertainties before review'],['生成供外部 AI 批判性复核的提示词','Build a prompt for critique by an external AI']],
  audience:['希望练习临床推理，而不想让 AI 先给答案的学习者。','Learners practicing clinical reasoning without an AI giving the first answer.'],
  example:['用合成病例先写下三个假设，再核对 AI 反问是否针对证据，而不是换个方式复述。','List three hypotheses for a fictional case, then see whether the AI challenges the evidence rather than rephrasing it.'],
 },
};
