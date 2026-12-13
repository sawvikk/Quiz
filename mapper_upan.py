import os
import json

def generate_upanishad_dataset_robust(base_path):
    # প্রধান ১২টি উপনিষদের জন্য লুপ (u1 থেকে u12)
    for u_idx in range(1, 13):
        u_folder_name = f"u{u_idx}"
        u_folder_path = os.path.join(base_path, u_folder_name)
        
        # 🌟 যদি u1, u2... ফোল্ডারটি পিসিতে না থাকে, তবে সেটি স্বয়ংক্রিয়ভাবে তৈরি হবে
        if not os.path.exists(u_folder_path):
            os.makedirs(u_folder_path, exist_ok=True)
            print(f"Created missing folder: {u_folder_path}")
            
        mapping_file_path = os.path.join(u_folder_path, "mapping.json")
        adhyay_count = 0
        
        # mapping.json ফাইলটি চেক করা
        if os.path.exists(mapping_file_path):
            try:
                with open(mapping_file_path, 'r', encoding='utf-8') as f:
                    mapping_data = json.load(f)
                # ডাইনামিকালি 'a1', 'a2' কী গণনা করা
                adhyay_count = sum(1 for key in mapping_data.keys() if key.startswith('a') and key[1:].isdigit())
            except Exception as e:
                print(f"Error reading {mapping_file_path}: {e}. Falling back to default.")
        
        # 🌟 যদি mapping.json না থাকে বা তাতে কোনো অধ্যায় উল্লেখ না থাকে, 
        # তবে সুরক্ষার জন্য কমপক্ষে ১টি ডিফল্ট অধ্যায় (a1) তৈরি করার ব্যবস্থা
        if adhyay_count == 0:
            print(f"No adhyay configuration found in {u_folder_name}. Creating at least 1 default adhyay (a1).")
            adhyay_count = 1
            
        print(f"Processing {u_folder_name}: Structuring {adhyay_count} adhyays...")
        
        # adhyay_count অনুযায়ী a1, a2, ... ডিরেক্টরি এবং data.json তৈরি
        for a_idx in range(1, adhyay_count + 1):
            a_folder_name = f"a{a_idx}"
            a_folder_path = os.path.join(u_folder_path, a_folder_name)
            
            # অধ্যায়ের ফোল্ডার না থাকলে তৈরি করা (যেমন: u1/a1)
            os.makedirs(a_folder_path, exist_ok=True)
            
            # nested data.json ফাইলের পাথ
            data_file_path = os.path.join(a_folder_path, "data.json")
            
            # যদি data.json ফাইলটি আগে থেকে না থাকে, তবে খালি কুইজ অ্যারে [] তৈরি করা
            if not os.path.exists(data_file_path):
                with open(data_file_path, 'w', encoding='utf-8') as df:
                    json.dump([], df, ensure_ascii=False, indent=2)
                    
    print("\n[সফল] উপনিষদ ডেটাসেটের শক্তিশালী স্ট্রাকচার জেনারেশন সম্পন্ন হয়েছে!")

# উপনিষদের রুট ডিরেক্টরি পাথ
base_directory = r"C:\Users\USER\Documents\Brojo Mesu\Quiz Game Web\dataset\Upanishad"

# ফাংশনটি রান করা
generate_upanishad_dataset_robust(base_directory)