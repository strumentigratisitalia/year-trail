const c=require("all-the-cities");require("fs").writeFileSync("cit.json",JSON.stringify(c.map(x=>[x.name,x.loc.coordinates[1],x.loc.coordinates[0],x.population,x.country,x.featureCode])))
