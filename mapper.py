import os
import json

def generate_mahabharata_dataset(base_path):
    # Loop through folders p1 to p18
    for p_idx in range(1, 19):
        p_folder_name = f"p{p_idx}"
        p_folder_path = os.path.join(base_path, p_folder_name)
        mapping_file_path = os.path.join(p_folder_path, "mapping.json")
        
        # Check if the p folder and its mapping.json file exist
        if not os.path.exists(mapping_file_path):
            print(f"Skipping: {mapping_file_path} not found.")
            continue
            
        try:
            # Open and read the mapping.json file
            with open(mapping_file_path, 'r', encoding='utf-8') as f:
                mapping_data = json.load(f)
            
            # Find the total number of adhyays. 
            # It dynamically calculates how many keys start with 'a' (e.g., 'a1', 'a2'...)
            adhyay_count = sum(1 for key in mapping_data.keys() if key.startswith('a') and key[1:].isdigit())
            
            print(f"Processing {p_folder_name}: Found {adhyay_count} adhyays.")
            
            # Create a1, a2, ... directories up to the adhyay_count
            for a_idx in range(1, adhyay_count + 1):
                a_folder_name = f"a{a_idx}"
                a_folder_path = os.path.join(p_folder_path, a_folder_name)
                
                # Create the directory if it doesn't exist
                os.makedirs(a_folder_path, exist_ok=True)
                
                # Path for the nested data.json
                data_file_path = os.path.join(a_folder_path, "data.json")
                
                # Write an empty JSON object/array if it doesn't already exist 
                # (Change {} to [] if you prefer your default empty file to be a list)
                if not os.path.exists(data_file_path):
                    with open(data_file_path, 'w', encoding='utf-8') as df:
                        json.dump({}, df, ensure_ascii=False, indent=2)
                        
        except Exception as e:
            print(f"Error processing {p_folder_name}: {e}")

    print("\nDataset structure generation completed successfully!")

# Define your root directory path
base_directory = r"C:\Users\USER\Documents\Brojo Mesu\Quiz Game Web\dataset\Mahabharata"

# Run the function
generate_mahabharata_dataset(base_directory)