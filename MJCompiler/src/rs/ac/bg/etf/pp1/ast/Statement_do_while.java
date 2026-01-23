// generated with ast extension for cup
// version 0.8
// 23/0/2026 0:12:53


package rs.ac.bg.etf.pp1.ast;

public class Statement_do_while extends Statement {

    private DoSeparate DoSeparate;
    private StatementNonTerm StatementNonTerm;
    private WhileSeparate WhileSeparate;
    private Condition Condition;
    private DoWhileComma DoWhileComma;

    public Statement_do_while (DoSeparate DoSeparate, StatementNonTerm StatementNonTerm, WhileSeparate WhileSeparate, Condition Condition, DoWhileComma DoWhileComma) {
        this.DoSeparate=DoSeparate;
        if(DoSeparate!=null) DoSeparate.setParent(this);
        this.StatementNonTerm=StatementNonTerm;
        if(StatementNonTerm!=null) StatementNonTerm.setParent(this);
        this.WhileSeparate=WhileSeparate;
        if(WhileSeparate!=null) WhileSeparate.setParent(this);
        this.Condition=Condition;
        if(Condition!=null) Condition.setParent(this);
        this.DoWhileComma=DoWhileComma;
        if(DoWhileComma!=null) DoWhileComma.setParent(this);
    }

    public DoSeparate getDoSeparate() {
        return DoSeparate;
    }

    public void setDoSeparate(DoSeparate DoSeparate) {
        this.DoSeparate=DoSeparate;
    }

    public StatementNonTerm getStatementNonTerm() {
        return StatementNonTerm;
    }

    public void setStatementNonTerm(StatementNonTerm StatementNonTerm) {
        this.StatementNonTerm=StatementNonTerm;
    }

    public WhileSeparate getWhileSeparate() {
        return WhileSeparate;
    }

    public void setWhileSeparate(WhileSeparate WhileSeparate) {
        this.WhileSeparate=WhileSeparate;
    }

    public Condition getCondition() {
        return Condition;
    }

    public void setCondition(Condition Condition) {
        this.Condition=Condition;
    }

    public DoWhileComma getDoWhileComma() {
        return DoWhileComma;
    }

    public void setDoWhileComma(DoWhileComma DoWhileComma) {
        this.DoWhileComma=DoWhileComma;
    }

    public void accept(Visitor visitor) {
        visitor.visit(this);
    }

    public void childrenAccept(Visitor visitor) {
        if(DoSeparate!=null) DoSeparate.accept(visitor);
        if(StatementNonTerm!=null) StatementNonTerm.accept(visitor);
        if(WhileSeparate!=null) WhileSeparate.accept(visitor);
        if(Condition!=null) Condition.accept(visitor);
        if(DoWhileComma!=null) DoWhileComma.accept(visitor);
    }

    public void traverseTopDown(Visitor visitor) {
        accept(visitor);
        if(DoSeparate!=null) DoSeparate.traverseTopDown(visitor);
        if(StatementNonTerm!=null) StatementNonTerm.traverseTopDown(visitor);
        if(WhileSeparate!=null) WhileSeparate.traverseTopDown(visitor);
        if(Condition!=null) Condition.traverseTopDown(visitor);
        if(DoWhileComma!=null) DoWhileComma.traverseTopDown(visitor);
    }

    public void traverseBottomUp(Visitor visitor) {
        if(DoSeparate!=null) DoSeparate.traverseBottomUp(visitor);
        if(StatementNonTerm!=null) StatementNonTerm.traverseBottomUp(visitor);
        if(WhileSeparate!=null) WhileSeparate.traverseBottomUp(visitor);
        if(Condition!=null) Condition.traverseBottomUp(visitor);
        if(DoWhileComma!=null) DoWhileComma.traverseBottomUp(visitor);
        accept(visitor);
    }

    public String toString(String tab) {
        StringBuffer buffer=new StringBuffer();
        buffer.append(tab);
        buffer.append("Statement_do_while(\n");

        if(DoSeparate!=null)
            buffer.append(DoSeparate.toString("  "+tab));
        else
            buffer.append(tab+"  null");
        buffer.append("\n");

        if(StatementNonTerm!=null)
            buffer.append(StatementNonTerm.toString("  "+tab));
        else
            buffer.append(tab+"  null");
        buffer.append("\n");

        if(WhileSeparate!=null)
            buffer.append(WhileSeparate.toString("  "+tab));
        else
            buffer.append(tab+"  null");
        buffer.append("\n");

        if(Condition!=null)
            buffer.append(Condition.toString("  "+tab));
        else
            buffer.append(tab+"  null");
        buffer.append("\n");

        if(DoWhileComma!=null)
            buffer.append(DoWhileComma.toString("  "+tab));
        else
            buffer.append(tab+"  null");
        buffer.append("\n");

        buffer.append(tab);
        buffer.append(") [Statement_do_while]");
        return buffer.toString();
    }
}
