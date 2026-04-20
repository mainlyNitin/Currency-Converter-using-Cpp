#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    int choice;
    double amount, converted;

    // Currency rates (1 INR -> X currency)
    const double usd = 0.012; // 💵 US Dollar
    const double eur = 0.011; // 💶 Euro
    const double gbp = 0.0095; // 💷 British Pound
    const double jpy = 1.70;   // 💴 Japanese Yen

    cout << "🌟 Welcome to Simple Currency Converter 🌟" << endl;
    cout << "------------------------------------------" << endl;

    // Main loop: allow multiple conversions until user exits
    while (true) {
        cout << "\nPlease choose a currency to convert your INR 💰 into:\n";
        cout << "1️⃣ USD (United States Dollar)\n";
        cout << "2️⃣ EUR (Euro)\n";
        cout << "3️⃣ GBP (British Pound)\n";
        cout << "4️⃣ JPY (Japanese Yen)\n";
        cout << "5️⃣ Exit ❌\n";
        cout << "Enter your choice: ";
        if (!(cin >> choice)) {
            cout << "⚠️ Invalid input. Please enter a number between 1 and 5." << endl;
            cin.clear();
            cin.ignore(numeric_limits<streamsize>::max(), '\n');
            continue;
        }

        if (choice == 5) {
            cout << "🙏 Thank you for using the converter. Goodbye! 👋\n";
            break;
        }

        cout << "Enter the amount in INR ₹: ";
        if (!(cin >> amount)) {
            cout << "⚠️ Invalid amount. Please enter a numeric value." << endl;
            cin.clear();
            cin.ignore(numeric_limits<streamsize>::max(), '\n');
            continue;
        }
        if (amount < 0) {
            cout << "⚠️ Amount cannot be negative. Try again." << endl;
            continue;
        }

        cout << fixed << setprecision(2);

        switch (choice) {
            case 1:
                converted = amount * usd;
                cout << "💱 " << amount << " INR = " << converted << " USD 💵" << endl;
                break;
            case 2:
                converted = amount * eur;
                cout << "💱 " << amount << " INR = " << converted << " EUR 💶" << endl;
                break;
            case 3:
                converted = amount * gbp;
                cout << "💱 " << amount << " INR = " << converted << " GBP 💷" << endl;
                break;
            case 4:
                converted = amount * jpy;
                cout << "💱 " << amount << " INR = " << converted << " JPY 💴" << endl;
                break;
            default:
                cout << "⚠️ Invalid choice. Please try again!" << endl;
                break;
        }

        cout << "✅ Conversion complete. Have a great day! ☀️\n";
    }

    return 0;
}
