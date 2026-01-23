// generated with ast extension for cup
// version 0.8
// 23/0/2026 0:12:53


package rs.ac.bg.etf.pp1.ast;

public class Statement_if extends Statement {

    private Condition Condition;
    private StatementNonTerm StatementNonTerm;

    public Statement_if (Condition Condition, StatementNonTerm StatementNonTerm) {
        this.Condition=Condition;
        if(Condition!=null) Condition.setParent(this);
        this.StatementNonTerm=StatementNonTerm;
        if(StatementNonTerm!=null) StatementNonTerm.setParent(this);
    }

    public Condition getCondition() {
        return Condition;
    }

    public void setCondition(Condition Condition) {
        this.Condition=Condition;
    }

    public StatementNonTerm getStatementNonTerm() {
        return StatementNonTerm;
    }

    public void setStatementNonTerm(StatementNonTerm StatementNonTerm) {
        this.StatementNonTerm=StatementNonTerm;
    }

    public void accept(Visitor visitor) {
        visitor.visit(this);
    }

    public void childrenAccept(Visitor visitor) {
        if(Condition!=null) Condition.accept(visitor);
        if(StatementNonTerm!=null) StatementNonTerm.accept(visitor);
    }

    public void traverseTopDown(Visitor visitor) {
        accept(visitor);
        if(Condition!=null) Condition.traverseTopDown(visitor);
        if(StatementNonTerm!=null) StatementNonTerm.traverseTopDown(visitor);
    }

    public void traverseBottomUp(Visitor visitor) {
        if(Condition!=null) Condition.traverseBottomUp(visitor);
        if(StatementNonTerm!=null) StatementNonTerm.traverseBottomUp(visitor);
        accept(visitor);
    }

    public String toString(String tab) {
        StringBuffer buffer=new StringBuffer();
        buffer.append(tab);
        buffer.append("Statement_if(\n");

        if(Condition!=null)
            buffer.append(Condition.toString("  "+tab));
        else
            buffer.append(tab+"  null");
        buffer.append("\n");

        if(StatementNonTerm!=null)
            buffer.append(StatementNonTerm.toString("  "+tab));
        else
            buffer.append(tab+"  null");
        buffer.append("\n");

        buffer.append(tab);
        buffer.append(") [Statement_if]");
        return buffer.toString();
    }
}
