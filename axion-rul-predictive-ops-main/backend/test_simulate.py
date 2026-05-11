from main import simulate, SimulationRequest

print("Testing simulate function...")
request = SimulationRequest(
    thrust=90,
    ambient=20,
    washInterval=120,
    maintenance=50,
    assetId="ENG-1001"
)

response = simulate(request)
print("Factor:", response['factor'])
print("Final scenario RUL:", response['final']['scenario'])
print("Baseline scenario RUL:", response['final']['baseline'])
print("Successfully tested simulate.")
