// generated with ast extension for cup
// version 0.8
// 23/0/2026 0:12:53


package rs.ac.bg.etf.pp1.ast;

public class Statement_for extends Statement {

    private ForSeparate ForSeparate;
    private DesignatorStatement DesignatorStatement;
    private DesignatorEpsilon DesignatorEpsilon;
    private Condition Condition;
    private DesignatorStatement DesignatorStatement1;
    private StatementNonTerm StatementNonTerm;

    public Statement_for (ForSeparate ForSeparate, DesignatorStatement DesignatorStatement, DesignatorEpsilon DesignatorEpsilon, Condition Condition, DesignatorStatement DesignatorStatement1, StatementNonTerm StatementNonTerm) {
        this.ForSeparate=ForSeparate;
        if(ForSeparate!=null) ForSeparate.setParent(this);
        this.DesignatorStatement=DesignatorStatement;
        if(DesignatorStatement!=null) DesignatorStatement.setParent(this);
        this.DesignatorEpsilon=DesignatorEpsilon;
        if(DesignatorEpsilon!=null) DesignatorEpsilon.setParent(this);
        this.Condition=Condition;
        if(Condition!=null) Condition.setParent(this);
        this.DesignatorStatement1=DesignatorStatement1;
        if(DesignatorStatement1!=null) DesignatorStatement1.setParent(this);
        this.StatementNonTerm=StatementNonTerm;
        if(StatementNonTerm!=null) StatementNonTerm.setParent(this);
    }

    public ForSeparate getForSeparate() {
        return ForSeparate;
    }

    public void setForSeparate(ForSeparate ForSeparate) {
        this.ForSeparate=ForSeparate;
    }

    public DesignatorStatement getDesignatorStatement() {
        return DesignatorStatement;
    }

    public void setDesignatorStatement(DesignatorStatement DesignatorStatement) {
        this.DesignatorStatement=DesignatorStatement;
    }

    public DesignatorEpsilon getDesignatorEpsilon() {
        return DesignatorEpsilon;
    }

    public void setDesignatorEpsilon(DesignatorEpsilon DesignatorEpsilon) {
        this.DesignatorEpsilon=DesignatorEpsilon;
    }

    public Condition getCondition() {
        return Condition;
    }

    public void setCondition(Condition Condition) {
        this.Condition=Condition;
    }

    public DesignatorStatement getDesignatorStatement1() {
        return DesignatorStatement1;
    }

    public void setDesignatorStatement1(DesignatorStatement DesignatorStatement1) {
        this.DesignatorStatement1=DesignatorStatement1;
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
        if(ForSeparate!=null) ForSeparate.accept(visitor);
        if(DesignatorStatement!=null) DesignatorStatement.accept(visitor);
        if(DesignatorEpsilon!=null) DesignatorEpsilon.accept(visitor);
        if(Condition!=null) Condition.accept(visitor);
        if(DesignatorStatement1!=null) DesignatorStatement1.accept(visitor);
        if(StatementNonTerm!=null) StatementNonTerm.accept(visitor);
    }

    public void traverseTopDown(Visitor visitor) {
        accept(visitor);
        if(ForSeparate!=null) ForSeparate.traverseTopDown(visitor);
        if(DesignatorStatement!=null) DesignatorStatement.traverseTopDown(visitor);
        if(DesignatorEpsilon!=null) DesignatorEpsilon.traverseTopDown(visitor);
        if(Condition!=null) Condition.traverseTopDown(visitor);
        if(DesignatorStatement1!=null) DesignatorStatement1.traverseTopDown(visitor);
        if(StatementNonTerm!=null) StatementNonTerm.traverseTopDown(visitor);
    }

    public void traverseBottomUp(Visitor visitor) {
        if(ForSeparate!=null) ForSeparate.traverseBottomUp(visitor);
        if(DesignatorStatement!=null) DesignatorStatement.traverseBottomUp(visitor);
        if(DesignatorEpsilon!=null) DesignatorEpsilon.traverseBottomUp(visitor);
        if(Condition!=null) Condition.traverseBottomUp(visitor);
        if(DesignatorStatement1!=null) DesignatorStatement1.traverseBottomUp(visitor);
        if(StatementNonTerm!=null) StatementNonTerm.traverseBottomUp(visitor);
        accept(visitor);
    }

    public String toString(String tab) {
        StringBuffer buffer=new StringBuffer();
        buffer.append(tab);
        buffer.append("Statement_for(\n");

        if(ForSeparate!=null)
            buffer.append(ForSeparate.toString("  "+tab));
        else
            buffer.append(tab+"  null");
        buffer.append("\n");

        if(DesignatorStatement!=null)
            buffer.append(DesignatorStatement.toString("  "+tab));
        else
            buffer.append(tab+"  null");
        buffer.append("\n");

        if(DesignatorEpsilon!=null)
            buffer.append(DesignatorEpsilon.toString("  "+tab));
        else
            buffer.append(tab+"  null");
        buffer.append("\n");

        if(Condition!=null)
            buffer.append(Condition.toString("  "+tab));
        else
            buffer.append(tab+"  null");
        buffer.append("\n");

        if(DesignatorStatement1!=null)
            buffer.append(DesignatorStatement1.toString("  "+tab));
        else
            buffer.append(tab+"  null");
        buffer.append("\n");

        if(StatementNonTerm!=null)
            buffer.append(StatementNonTerm.toString("  "+tab));
        else
            buffer.append(tab+"  null");
        buffer.append("\n");

        buffer.append(tab);
        buffer.append(") [Statement_for]");
        return buffer.toString();
    }
}
