import React, { useEffect, useState } from "react";

export default function DynamicFormModal({
    isOpen,
    onClose,
    onSave,
    title = "Form",
    subtitle,
    fields = [],
    initialValues = {},
    size = "lg"
}) {
    const [form, setForm] = useState({});
    const [touched, setTouched] = useState(false);
    const [dirty, setDirty] = useState({});
    const [isLoading, setIsLoading] = useState(false);
    
    // reset and initialize when modal opens
    useEffect(() => {
        if (!isOpen) {
            setForm({});
            setTouched(false);
            document.body.style.overflow = "auto";
        } else {
            // Set initial values when modal opens
            setForm(initialValues || {});
            setTouched(false);
            document.body.style.overflow = "hidden";
        }
    }, [isOpen, initialValues]);

    // ESC close
    useEffect(() => {
        const esc = (e) => e.key === "Escape" && onClose?.();
        if (isOpen) window.addEventListener("keydown", esc);
        return () => window.removeEventListener("keydown", esc);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    function updateField(name, value, field) {
        let v = value;

        // datatype handling
        switch (field.datatype) {
            case "number":
                v = v.replace(/\D/g, ""); // only digits
                break;

            case "float":
                v = v.replace(/[^0-9.]/g, "");
                break;

            case "alphanumeric":
                v = v.replace(/[^a-z0-9]/gi, "");
                break;

            case "uppercase":
                v = v.toUpperCase();
                break;

            case "custom":
                if (field.regex) {
                    const match = v.match(field.regex);
                    v = match ? match[0] : "";
                }
                break;

            default:
                break;
        }

        setForm((p) => ({ ...p, [name]: v }));
        setDirty((d) => ({ ...d, [name]: true }));
    }

    function validate() {
        for (const f of fields) {
            const v = form[f.name];

            if (f.required && !v?.toString().trim()) return false;
            if (f.match && v !== form[f.match]) return false;
            if (f.customValidate && !f.customValidate(v, form)) return false;
        }
        return true;
    }

    const isValid = validate();

    function submit(e) {
        e.preventDefault();
        setTouched(true);
        if (!isValid || isLoading) return;

        onSave?.({
            data: form,
            close: () => {
                setForm({});
                setTouched(false);
                onClose?.();
            },
            setLoading: setIsLoading
        });
    }

    const sizeMap = {
        sm: "max-w-md",
        md: "max-w-lg",
        lg: "max-w-2xl",
        xl: "max-w-4xl",
        full: "max-w-6xl"
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            {/* overlay */}
            <div
                className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* modal */}
            <div
                className={`relative w-full ${sizeMap[size]} bg-white rounded-3xl shadow-2xl overflow-hidden`}
            >
                {/* header */}
                <div className="px-8 pt-7 pb-5">
                    <div className="flex justify-between items-start">
                        <div>
                            <h6 className="text-lg font-semibold pb-10">Logo</h6>
                            <h2 className="text-3xl font-bold">{title}</h2>
                            {subtitle && (
                                <p className="text-gray-400 mt-1">{subtitle}</p>
                            )}
                        </div>

                        <button
                            onClick={onClose}
                            className="h-10 w-10 rounded-full hover:bg-gray-100 flex items-center justify-center"
                        >
                            ✕
                        </button>
                    </div>
                </div>

                {/* body */}
                <form onSubmit={submit} className="p-8 space-y-6 max-h-[70vh] overflow-auto">
                    {fields.map((field) => {
                        const value = form[field.name] || "";

                        const showMatchError =
                            field.match &&
                            form[field.match] &&
                            value &&
                            value !== form[field.match];

                        const showCustomError =
                            field.customValidate &&
                            value &&
                            !field.customValidate(value, form);

                        return (
                            <div key={field.name}>
                                <label className="block text-sm font-medium mb-2">
                                    {field.label}
                                </label>

                                <input
                                    type={field.type || (field.datatype === "number" ? "text" : "text")}
                                    value={value}
                                    placeholder={field.placeholder || ""}
                                    onChange={(e) =>
                                        updateField(field.name, e.target.value, field)
                                    }
                                    className={`w-full rounded-xl border px-4 py-3 focus:outline-none focus:ring-2 ${showMatchError || showCustomError
                                            ? "border-red-300 focus:ring-red-200"
                                            : "border-gray-200 focus:ring-purple-300"
                                        }`}
                                />

                                {showMatchError && (
                                    <p className="text-red-500 text-sm mt-1">
                                        {field.matchError || "Values do not match"}
                                    </p>
                                )}

                                {showCustomError && (
                                    <p className="text-red-500 text-sm mt-1">
                                        {field.customError}
                                    </p>
                                )}
                            </div>
                        );
                    })}

                    {/* footer */}
                    <div className="flex justify-between items-center pt-6">
                        <span className="text-sm text-gray-400">
                            © Influencer 2077
                        </span>

                        <button
                            type="submit"
                            disabled={!isValid || isLoading}
                            className={`px-7 py-3 rounded-xl text-white font-medium flex items-center gap-2 ${isValid && !isLoading
                                    ? "bg-[#6B4EFF]"
                                    : "bg-[#6B4EFF]/60 cursor-not-allowed"
                                }`}
                        >
                            {isLoading && (
                                <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            )}
                            {isLoading ? "Saving..." : "Save"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}