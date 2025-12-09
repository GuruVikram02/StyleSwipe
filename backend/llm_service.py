import requests
import os

# Using Mistral 7B Instruct which is good for chat/recommendation tasks
# This is a public endpoint, might be rate limited. 
# Ideally user provides token via env var HF_TOKEN
API_URL = "https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.2"

def get_style_advice(user_prefs: list[str], style_desc: str) -> str:
    """
    Generates style advice using LLM.
    user_prefs: list of strings like "Red Casual Shirt", "Blue Dress"
    style_desc: user's self-description e.g. "Edgy"
    """
    
    # Construct Prompt
    liked_items_str = ", ".join(user_prefs[:5]) # Limit to top 5 to save context
    prompt = f"""[INST] You are a professional fashion stylist.
The user describes their style as "{style_desc}".
They have liked the following items: {liked_items_str}.

Based on this, provide a 3-sentence summary of their style persona and suggest 2 outfit combinations they might like.
Keep it punchy, encourage them to try new things.
[/INST]"""

    headers = {}
    # Check for token in env
    token = os.environ.get("HF_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"
    
    try:
        response = requests.post(API_URL, headers=headers, json={"inputs": prompt, "parameters": {"max_new_tokens": 150, "temperature": 0.7}})
        response.raise_for_status()
        
        # HF Inference API returns list of dicts potentially
        result = response.json()
        if isinstance(result, list) and len(result) > 0:
            generated_text = result[0].get("generated_text", "")
            # Clean up prompt from output if model repeats it (common with some pipelines)
            # Mistral Instruct usually returns prompt + completion, or just completion depending on endpoint config
            if "[/INST]" in generated_text:
                return generated_text.split("[/INST]")[1].strip()
            return generated_text.strip()
        return "You have a great sense of style! Keep exploring bold choices."
    except Exception as e:
        print(f"LLM Error: {e}")
        return "Our AI stylist is currently on a coffee break, but you have great taste!"
