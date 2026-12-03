// Test Java script one
print("Hello, World!")
print("Bolo")

// Testing variables
var num = 42;
var city = "San Francisco";
var population = 873965

print(num)
print(city)
print(population)

print("The value for the population variable is:" , population)

// Lists, Tuples and Dictionaries
var cities = ["Vizag", "Tirupathi", "Nellore", "Vijayawada"]
var citydata = {
  "city" : "Vizag",
  "coordinates" : [17.4138, 83.1732],
  "population" : 2514213
};

print (city)
print(citydata)

// Functions
var my_hello_function = function(string) {
  return "Hello" + string + "!";
}
print(my_hello_function("World"))

var greet = function(name){
  return "Hello" + name;
}
print(greet("World"))
print(greet("Readers"))
