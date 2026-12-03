var a = 19
var b = 20

print(a)
var result = a + b
print (result, "javascript way")

var test = a - b
print(test)

var meth = (a+b) * (a-b)
print(meth)

//Following earth engine commands
var result = ee.Number(a).add(b)
print(result, "Earth Engine Way")

var yearlist = ee.List.sequence(1980, 2020, 5)
print(yearlist)
