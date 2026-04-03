let costChart, rowChart, compareChart;
let historyList = [];
let nodesList = [];
let lastQueryData = {};

// EXAMPLES
document.getElementById("examples").onchange = function(){
  document.getElementById("query").value = this.value;
};

// EXECUTION
function runExecution(){
  let steps = ["Scanning...", "Filtering...", "Optimizing...", "Returning"];
  let i = 0;
  let status = document.getElementById("status");

  let interval = setInterval(()=>{
    status.innerText = steps[i];
    i++;
    if(i>=steps.length){
      clearInterval(interval);
      status.innerText = "✅ Completed";
    }
  },800);
}

// MAIN
function runQuery(){
  let q = document.getElementById("query").value;
  if(!q) return;

  runExecution();

  document.getElementById("originalQuery").innerText = q;

  historyList.push(q);
  updateHistory();

  let cost = 200;
  let rows = 1000;
  let suggestion = "";

  if(q.includes("WHERE")){
    cost -= 50;
    rows /= 5;
    suggestion += "✔ WHERE reduces rows<br>";
  }

  if(q.includes("*")){
    cost += 30;
    suggestion += "⚠ Avoid SELECT *<br>";
  }

  if(q.includes("JOIN")){
    cost += 50;
    suggestion += "🔗 JOIN increases cost<br>";
  }

  // ✅ FIXED: Always unoptimized first
  let complexity = "O(n)";

  document.getElementById("suggestion").innerHTML = suggestion;

  document.getElementById("complexity").innerHTML = `
    <b>Before Optimization:</b> ${complexity}
  `;

  updateCharts(cost, rows);

  lastQueryData = { query:q, cost, rows, complexity };

  drawTree(buildTreeData(q));
}

// OPTIMIZATION
function applyOptimization(){

  let q = document.getElementById("query").value;
  if(!q) return;

  let optimized = q;

  if(q.includes("*")){
    optimized = optimized.replace("*","id, name");
  }

  if(q.includes("WHERE")){
    optimized += " /* using index */";
  }

  document.getElementById("optimizedQuery").innerText = optimized;

  generateComparison(optimized);
}

// COMPARISON
function generateComparison(optimized){

  let optCost = lastQueryData.cost - 60;
  let optRows = Math.floor(lastQueryData.rows / 2);
  let optComplexity = "O(log n)";

  document.getElementById("comparison").innerHTML = `
    <b>Cost:</b> ${lastQueryData.cost} → ${optCost}<br>
    <b>Rows:</b> ${lastQueryData.rows} → ${optRows}<br><br>

    <b>Time Complexity:</b><br>
    Before: ${lastQueryData.complexity}<br>
    After: ${optComplexity}
  `;

  drawCompareChart(
    lastQueryData.cost,
    optCost,
    lastQueryData.rows,
    optRows
  );
}

// CHARTS
function updateCharts(cost, rows){

  if(costChart) costChart.destroy();
  if(rowChart) rowChart.destroy();

  costChart = new Chart(document.getElementById("costChart"),{
    type:"bar",
    data:{labels:["Cost"], datasets:[{data:[cost]}]}
  });

  rowChart = new Chart(document.getElementById("rowChart"),{
    type:"line",
    data:{labels:["Before","After"], datasets:[{data:[1000,rows]}]}
  });
}

// COMPARISON GRAPH
function drawCompareChart(oC,nC,oR,nR){

  if(compareChart) compareChart.destroy();

  compareChart = new Chart(document.getElementById("compareChart"),{
    type:"bar",
    data:{
      labels:["Cost","Rows"],
      datasets:[
        {label:"Original", data:[oC,oR]},
        {label:"Optimized", data:[nC,nR]}
      ]
    }
  });
}

// HISTORY
function updateHistory(){
  let list = document.getElementById("history");
  list.innerHTML = "";

  historyList.forEach(q=>{
    let li = document.createElement("li");
    li.innerText = q;
    list.appendChild(li);
  });
}

// TREE
function buildTreeData(query){
  let root = { name:"SELECT" };

  if(query.includes("JOIN")){
    root.children = [{
      name:"JOIN",
      children:[
        {name:"TABLE A"},
        {name:"TABLE B"}
      ]
    }];
  }
  else if(query.includes("WHERE")){
    root.children = [{
      name:"FILTER",
      children:[{name:"TABLE"}]
    }];
  }
  else{
    root.children = [{name:"TABLE"}];
  }

  return root;
}

// DRAW TREE
function drawTree(data){

  let svg = d3.select("#treeSVG");
  svg.selectAll("*").remove();

  let root = d3.hierarchy(data);
  d3.tree().size([600,250])(root);

  svg.selectAll("line")
    .data(root.links())
    .enter()
    .append("line")
    .attr("x1",d=>d.source.x+50)
    .attr("y1",d=>d.source.y+50)
    .attr("x2",d=>d.target.x+50)
    .attr("y2",d=>d.target.y+50)
    .attr("stroke","white");

  let node = svg.selectAll("g")
    .data(root.descendants())
    .enter()
    .append("g")
    .attr("class","node")
    .attr("transform",d=>`translate(${d.x+50},${d.y+50})`);

  node.append("circle").attr("r",22);

  node.append("text")
    .attr("dy","0.35em")
    .attr("text-anchor","middle")
    .text(d=>d.data.name);

  nodesList = node.nodes();
}

// ANIMATION
function animateTree(){
  let i = 0;
  let interval = setInterval(()=>{
    if(i>0) d3.select(nodesList[i-1]).classed("active",false);
    if(i<nodesList.length){
      d3.select(nodesList[i]).classed("active",true);
      i++;
    } else clearInterval(interval);
  },700);
}

// RESET
function resetAll(){
  location.reload();
}