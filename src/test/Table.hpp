/*
 *   Copyright (c) 2026 Robin E. R. Davies
 *   All rights reserved.

 *   Permission is hereby granted, free of charge, to any person obtaining a copy
 *   of this software and associated documentation files (the "Software"), to deal
 *   in the Software without restriction, including without limitation the rights
 *   to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 *   copies of the Software, and to permit persons to whom the Software is
 *   furnished to do so, subject to the following conditions:
 
 *   The above copyright notice and this permission notice shall be included in all
 *   copies or substantial portions of the Software.
 
 *   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 *   IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 *   FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 *   AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 *   LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 *   OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 *   SOFTWARE.
 */

#include <vector>
#include <string>
#include <variant>
#include <functional>
#include <map>
#include <iostream>
#include <sstream>
#include <iomanip>


namespace toob {

    class Table {
    public: 
        using TableEntry = std::variant<long long,double,std::string>;
        using TableRow = std::vector<TableEntry>;
        using FormatFunction = std::function<std::string (const TableEntry&value)>;

        Table() {
        }

        void Add(const std::string&columnName, const TableEntry&value) 
        {
            TableRow & row = AssureRow();
            size_t columnIndex = ColumnIndex(columnName);
            if (row.size() <= columnIndex)
            {
                row.resize(columnIndex+1);
            }
            row[columnIndex] = value;

        }
        void Add(const std::string &columnName, long long value) { 
            Add(columnName, TableEntry(value));

        }
        void Add(const std::string&columnName, double value){
            Add(columnName, TableEntry(value));

        }
        void Add(const std::string &columnName, std::string&value)
        {
            Add(columnName, TableEntry(value));
        }

        void NextRow() {
            ++rowIndex;
        }


        size_t ColumnIndex(const std::string &columnName) 
        {
            auto f = columnIndices.find(columnName);
            if (f != columnIndices.end())
            {
                return f->second;
            }
            size_t index = columnInfo.size();
            ColumnEntry ci;
            ci.name = columnName;
            columnInfo.push_back(std::move(ci));
            columnIndices[columnName] = index;
            return index;
        }

         void Print(std::ostream&s)
         {
            std::vector<size_t> columnWidths;
            columnWidths.resize(columnInfo.size());

            for (size_t i = 0; i < columnWidths.size(); ++i) 
            {
                columnWidths[i] = CalculateColumnWidth(i);
            }
            for (size_t i = 0; i < columnInfo.size(); ++i)
            {
                if (i != 0) s << ' ';

                std::string columnName = columnInfo[i].name;
                size_t columnWidth = columnWidths[i];
                s << columnName << std::string(columnWidth - columnName.size(), ' ');
            }
            s << std::endl;
            for (size_t row = 0; row < data.size(); ++row) 
            {
                const auto &rowData = data[row];
                for (size_t col = 0; col < columnInfo.size(); ++col)
                {
                    size_t columnWidth = columnWidths[col];
                    if (col != 0) s << ' ';
                    std::string strValue = FormatEntry(row,col,columnWidth);
                    s << strValue;
                }
                s << std::endl;
            }
         }

         std::string FormatEntry(size_t row, size_t column) const {
            const TableEntry&value = data[row][column];
            const auto *s = std::get_if<std::string>(&value);
            if (s) {
                return *s;
            }
            const auto *dbl = std::get_if<double>(&value);
            if (dbl) {
                std::stringstream s;
                s << std::fixed;
                s.precision(3);
                s << *dbl;
                return s.str();
            }
            const auto *lval = std::get_if<long long>(&value);
            if (lval) 
            {
                std::stringstream s;
                s << *lval;
                return s.str();
            }
            return "#NULL";
         }
        std::string FormatEntry(size_t row, size_t column, size_t maxWidth) const 
        {
            std::string result = FormatEntry(row,column);
            const TableEntry&value = data[row][column];
            const auto *s = std::get_if<std::string>(&value);
            if (s && result.size() < maxWidth)
            {
                result.append(maxWidth - result.size(), ' ');
            }
            else if (result.size() < maxWidth)
            {
                result.insert(0, maxWidth - result.size(), ' ');
            }
            
            return result;
        }

    private:
         size_t CalculateColumnWidth(size_t column) {
            size_t maxWidth = 0;
            for (size_t row = 0; row < data.size(); ++row) 
            {
                std::string strValue = FormatEntry(row,column); 
                maxWidth = std::max(strValue.size(),maxWidth);
            }
            maxWidth = std::max(maxWidth, columnInfo[column].name.size());
            return maxWidth;
         }
         TableRow& AssureRow() {
            if (rowIndex >= data.size()) {
                data.resize(rowIndex+1);
                data[rowIndex].reserve(columnInfo.size());
            }
            TableRow &result = data[rowIndex];
            return result;
        }

        struct ColumnEntry {
            std::string name;
            FormatFunction formatter;
        };
        std::vector<ColumnEntry> columnInfo;
        std::map<std::string,size_t> columnIndices;

        size_t rowIndex = 0;
        std::vector<TableRow> data;
    };

};